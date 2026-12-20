"""Play the published bytes from a clean folder using simulated controllers."""
from argparse import ArgumentParser
from pathlib import Path
import subprocess
import tempfile
from zipfile import ZipFile

from package import contents, digest, release, require, root, safe


def run(*command):
    print("\n>>>", " ".join(map(str, command)), flush=True)
    subprocess.run(command, cwd=root, check=True)


def verify_archives(directory):
    stamp, packages = contents()
    checksums = []
    for index, (name, prefix, files) in enumerate(packages):
        archive = safe(release / (name + ".zip"))
        checksums.append(f"{digest(archive)}  {archive.name}\n")
        with ZipFile(archive) as z:
            expected = {prefix + "/" + key: file for key, file in files.items()}
            require(not z.comment and sorted(z.namelist()) == sorted(expected),
                    f"Unexpected contents of {archive.name}")
            for member, source in expected.items():
                info = z.getinfo(member)
                mode = 0o100755 if source.suffix == ".sh" else 0o100644
                require(not info.comment and not info.extra and info.external_attr >> 16 == mode
                        and info.date_time == (stamp.year, stamp.month, stamp.day, 0, 0, 0),
                        f"Unexpected metadata for {member}")
                require(z.read(member) == source.read_bytes(), f"Stale ZIP member {member}")
                if index == 0:
                    z.extract(member, directory)
        print(f"Verified {archive.name} ({len(files)} files)")
    require(safe(release / "SHA256SUMS").read_bytes() == "".join(checksums).encode(),
            "Release checksum mismatch")


def verify(directory, args):
    verify_archives(directory)
    if args.album:
        run("python3", "-B", "tools/album.py")
    if args.archives_only:
        return
    folder = directory / "Splitstone"
    site = folder / "site"
    entry = site / "index.html"
    run("node", "tools/log.mjs", site / "developer-log.html")
    if args.native:
        run("bash", "tools/native.sh", folder / "cartridge.xml")
    crews = ["0", "13", "013", "0123"]
    for engine in ["webkit", "chromium"]:
        for i, crew in enumerate(crews):
            route = "diamond" if (i % 2) == (engine == "webkit") else "graphite"
            switches = ["--switch"] if engine == "webkit" else []
            width = 1920 if (i + int(engine == "webkit")) % 2 == 0 else 1280
            run("node", "tools/play.mjs", f"--engine={engine}", f"--entry={entry}",
                f"--route={route}", f"--crew={crew}", f"--width={width}", "--collect", "--chapter2",
                f"--out=.work/verified/{engine}-{crew}-{route}", *switches)
        for crew, extra in [("0", []), ("0123", ["--six"])]:
            run("node", "tools/play.mjs", f"--engine={engine}", f"--entry={entry}",
                f"--crew={crew}", "--arcade", f"--out=.work/verified/{engine}-{crew}-arcade", *extra)
    for test in ("controls", "transfers", "keyboard", "restricted", "audio", "return", "club", "party", "shore"):
        run("node", f"tools/{test}.mjs", entry)
    if args.loopback:
        run("node", "tools/server-check.mjs", site)
    if args.profile:
        for engine in ["webkit", "chromium"]:
            run("node", "tools/profile.mjs", engine, "1920", entry)
    print("\nAll selected release checks passed.", flush=True)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--archives-only", action="store_true", help="Skip gameplay checks")
    parser.add_argument("--album", action="store_true", help="Decode all tracks using FFmpeg and FFprobe")
    parser.add_argument("--native", action="store_true", help="Run the macOS TeleOS integration test")
    parser.add_argument("--loopback", action="store_true", help="Also test a temporary nested static site")
    parser.add_argument("--profile", action="store_true", help="Measure real-time callbacks at 1080p")
    settings = parser.parse_args()
    (root / ".work").mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=root / ".work") as scratch:
        verify(Path(scratch), settings)
