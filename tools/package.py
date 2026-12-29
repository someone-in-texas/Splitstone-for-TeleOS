"""Verify and package the offline game. Standard library only, Python 3.9+."""
from datetime import date
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import struct
import tempfile
import xml.etree.ElementTree as ET
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo


root = Path(__file__).resolve().parents[1]
release = root / "release"
repository = "https://github.com/someone-in-texas/Splitstone-for-TeleOS"


def require(value, message):
    if not value:
        raise SystemExit(message)


def relative(path):
    return path.relative_to(root).as_posix()


def safe(path):
    require(path.is_file() and path.resolve() == path, f"Missing or linked input {path}")
    require(path.stat().st_size > 0, f"Empty input {path}")
    return path


def dimensions(path):
    with safe(path).open("rb") as f:
        header = f.read(24)
    require(header[:16] == b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR", f"Bad PNG header {path}")
    return struct.unpack(">II", header[16:24])


class Assets(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.log = path.name == "developer-log.html"
        self.names = []
        source = safe(path).read_text(encoding="utf-8")
        require(not re.search(r"(?i)https?:|@import|url\s*\(", source), f"External reference in {path}")
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        require(tag not in ("embed", "iframe", "object", "base", "link"), f"Unexpected {tag}")
        a = dict(attrs)
        require(not any(k.startswith("on") for k in a), "Inline event handler")
        if tag == "script":
            require(not self.log and a.get("src") == "splitstone.js", "Unexpected script")
        if tag == "img":
            require(self.log and a.get("alt"), "Missing scene description")
        for k in ("src", "href", "srcset", "poster", "action"):
            if k in a and not a[k].startswith("#"):
                self.names.append(a[k])


def cartridge(version):
    manifest = safe(root / "cartridge.xml")
    m = ET.parse(manifest).getroot()
    require(m.tag == "cartridge" and m.attrib == {"schema": "1", "id": "games.splitstone"}, "Wrong ID")
    require(m.findtext("title") == "Splitstone" and m.findtext("version") == version, "Version mismatch")
    require([node.text for node in m.findall("updatePolicy")] == ["version"],
            "Keep version notifications for playable updates")
    require(len(m.findall("repository")) == 1 and m.findtext("repository") == repository,
            "Unexpected cartridge update source")
    require(m.findtext("genre") and m.findtext("description") and m.findtext("controls"), "Incomplete metadata")
    stamp = date.fromisoformat(m.findtext("updated"))
    for tag, fields in {
        "players": {"min": "1", "max": "4"},
        "input": {"gamepads": "standard"},
        "portableSaves": {"api": "1", "model": "independent", "slots": "6",
                          "schema": "1", "validator": "campaign-v1.json"},
        "runtime": {"type": "web", "root": "site", "entry": "index.html",
                    "network": "offline", "suspension": "managed"},
        "developerLog": {"src": "developer-log.html"},
        "icon": {"src": "cover.png"},
    }.items():
        require(len(m.findall(tag)) == 1 and m.find(tag).attrib == fields, f"Invalid {tag}")
    cover = root / "cover.png"
    require(dimensions(cover) == (1024, 1024) and cover.stat().st_size < 5 * 1024**2, "Bad cover")
    site = root / "site"
    entry = site / "index.html"
    log = site / "developer-log.html"
    require(f'<h2>Version {version} <time datetime="{stamp.isoformat()}">' in
            safe(log).read_text(encoding="utf-8"), "Update the developer log version and date")
    bundle = safe(site / "splitstone.js")
    require(Assets(entry).names == [bundle.name], "Unexpected game asset")
    require(b"sourceMappingURL=" not in bundle.read_bytes(), "Remove development maps")
    names = Assets(log).names
    require("scenes/junction.png" in names and len(names) == len(set(names)), "Check developer log gallery")
    validator = safe(site / "campaign-v1.json")
    require(validator.stat().st_size <= 128*1024 and json.loads(validator.read_bytes()).get("type") == "object",
            "Invalid campaign validator")
    migration = safe(site / "teleos-save-migration.json")
    require(migration.stat().st_size <= 32768, "Oversized save migration")
    declaration = json.loads(migration.read_bytes())
    require(declaration["version"] == 1 and len(declaration["slots"]) == 6, "Check all six campaigns")
    for slot, row in enumerate(declaration["slots"], 1):
        key = f"splitstone.campaign.v2.{slot}"
        require(row["slot"] == slot and row["keys"] == [key, key + ".good"] and
                row["versions"] == {"version": 2, "curve": 2} and row["maxBytes"] == 510000,
                f"Check campaign {slot} and its last good copy")
    game = [entry, log, bundle, validator, migration]
    for name in names:
        require(re.fullmatch(r"scenes/[a-z0-9-]+\.png", name), f"Unexpected scene {name}")
        w, h = dimensions(site / name)
        require(w * 9 == h * 16 and w >= 640, f"Bad scene size {name}")
        game.append(site / name)
    disk = {f for f in site.rglob("*") if f.is_file() or f.is_symlink()}
    require(disk == set(game), f"Unreferenced runtime file {disk.symmetric_difference(game)}")
    print(f"Checked manifest, cover, offline entry, bundle, log and {len(names)} scenes")
    return stamp, [manifest, cover] + game


def records():
    folder = root / "docs/music"
    playlist = safe(folder / "Splitstone.m3u8")
    lines = playlist.read_text(encoding="utf-8").splitlines()
    names = [line for line in lines if line and not line.startswith("#")]
    require(lines[0] == "#EXTM3U" and len(names) == 27, "Incomplete album")
    songs = []
    for index, name in enumerate(names, 1):
        require(re.fullmatch(f"{index:02d}-[a-z0-9]+\\.m4a", name), f"Unexpected track {name}")
        path = safe(folder / name)
        with path.open("rb") as handle:
            require(handle.read(8)[4:] == b"ftyp", f"Bad track {name}")
        songs.append(path)
    require(set(folder.glob("*.m4a")) == set(songs), "Album and playlist disagree")
    return [playlist] + songs


def sources():
    names = ["README.md", "package.json", "package-lock.json",
             "tsconfig.json", ".prettierrc", ".gitignore"]
    items = [safe(root / name) for name in names]
    for folder, extensions in {
        "src": {".ts"}, "tests": {".mjs"}, "tools": {".mjs", ".swift", ".sh", ".py"},
        "docs": {".md", ".png"},
    }.items():
        for path in (root / folder).rglob("*"):
            if path.suffix in extensions and not any(part.startswith(".") for part in path.relative_to(root).parts):
                items.append(safe(path))
    return items


def guides(version, materials):
    readme = root / "README.md"
    notes = root / "docs/releases" / f"v{version}.md"
    testing = root / "docs/TESTING.md"
    intro = safe(readme).read_text(encoding="utf-8")
    release_notes = safe(notes).read_text(encoding="utf-8")
    game = f"Splitstone-{version}"
    link = repository + f"/releases/download/v{version}/" + game
    require(link + ".zip" in intro and link + "-Soundtrack.zip" in intro and
            repository + "/releases/tag/v" + version in intro, "Update the README download links")
    require(link + ".zip" in release_notes and game + "-Source.zip" in release_notes and
            game + "-Soundtrack.zip" in release_notes and "SHA256SUMS" in release_notes,
            "Update the release notes and download names")
    require(safe(testing).read_text(encoding="utf-8").splitlines()[0] ==
            "# Verifying Splitstone " + version, "Update the testing guide")
    files = set(materials)
    # All relative Markdown links and images must work from the unpacked source ZIP.
    for page in materials:
        if page.suffix != ".md":
            continue
        for ref in re.findall(r"\]\(([^)\s]+)\)", page.read_text(encoding="utf-8")):
            if ref.startswith(("https://", "#")):
                continue
            target = (page.parent / ref.split("#", 1)[0]).resolve()
            require(target in files, f"Broken link from {relative(page)} to {ref}")


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def export(dest, archive, prefix, files, stamp):
    """Stable member order, date, permissions and compression across clean builds."""
    target = dest / (archive + ".zip")
    with ZipFile(target, "w") as z:
        for name, path in sorted(files.items()):
            info = ZipInfo(prefix + "/" + name, (stamp.year, stamp.month, stamp.day, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (0o100755 if path.suffix == ".sh" else 0o100644) << 16
            info.compress_type = ZIP_STORED if path.suffix in (".m4a", ".png") else ZIP_DEFLATED
            z.writestr(info, safe(path).read_bytes())
    with ZipFile(target) as z:
        require(len(z.namelist()) == len(files), "Archive member count changed")
        for name, path in files.items():
            require(z.read(prefix + "/" + name) == path.read_bytes(), f"Round trip failed for {name}")
    print(f"{target.name}   {len(files)} files   {target.stat().st_size:,} bytes")
    return target


def contents():
    """Return the complete member list for each download, before writing any ZIP."""
    version = json.loads((root / "package.json").read_text())["version"]
    require(re.fullmatch(r"\d+\.\d+\.\d+", version), "Expected a numeric version")
    lock = json.loads(safe(root / "package-lock.json").read_text())
    require(lock["version"] == lock["packages"][""]["version"] == version, "Update package-lock.json")
    base = "Splitstone-" + version
    stamp, game = cartridge(version)
    tracks = records()
    materials = sources() + game + tracks
    require(len(set(materials)) == len(materials), "Duplicate source member")
    guides(version, materials)
    return stamp, [
        (base, "Splitstone", {relative(p): p for p in game}),
        (base + "-Soundtrack", "Splitstone Soundtrack", {p.name: p for p in tracks}),
        (base + "-Source", "Splitstone", {relative(p): p for p in materials}),
    ]


def main():
    stamp, packages = contents()
    require(not release.is_symlink(), "Release must be a local directory")
    release.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=release) as temp:
        dest = Path(temp)
        archives = [export(dest, *item, stamp) for item in packages]
        hashes = dest / "SHA256SUMS"
        hashes.write_text("".join(f"{digest(p)}  {p.name}\n" for p in archives), encoding="utf-8")
        for path in archives + [hashes]:
            path.replace(release / path.name)


if __name__ == "__main__":
    main()
