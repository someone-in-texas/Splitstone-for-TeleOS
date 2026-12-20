"""Check the stereo listening copies with FFmpeg and FFprobe."""
import json
import re
import subprocess

from package import records, require


def check_album():
    playlist, *songs = records()
    lines = playlist.read_text(encoding="utf-8").splitlines()
    require(len(lines) == 2 * len(songs) + 1, "Incorrect number of tracks or descriptions")
    total = 0
    peaks, levels = [], []
    for n, song in enumerate(songs, 1):
        description = re.fullmatch(r"#EXTINF:(\d+),(.+)", lines[n * 2 - 1])
        require(description and lines[n * 2] == song.name, f"Check playlist entry {n}")
        duration, title = description.groups()
        info = json.loads(subprocess.check_output([
            "ffprobe", "-v", "error", "-show_streams", "-show_format", "-show_chapters",
            "-print_format", "json", str(song),
        ]))
        require(len(info["streams"]) == 1 and not info["chapters"], f"Extra content in {song.name}")
        stream = info["streams"][0]
        require(stream["codec_name"] == "aac" and stream["channels"] == 2
                and stream["sample_rate"] == "24000", f"Unexpected encoding in {song.name}")
        require(stream.get("tags", {}) == {"language": "und", "handler_name": "SoundHandler"},
                f"Check stream metadata in {song.name}")
        tags = info["format"]["tags"].copy()
        for key in ("major_brand", "minor_version", "compatible_brands", "encoder"):
            tags.pop(key, None)
        require(tags == {"title": title, "artist": "Splitstone", "album": "Splitstone • The Fifth Note",
                         "track": f"{n}/{len(songs)}"}, f"Check album metadata in {song.name}")
        seconds = float(info["format"]["duration"])
        require(abs(seconds - int(duration)) <= 0.55, f"Check track length in {song.name}")
        total += seconds
        analysis = subprocess.run([
            "ffmpeg", "-hide_banner", "-nostats", "-xerror", "-i", str(song),
            "-af", "astats=reset=0", "-f", "null", "-",
        ], stderr=subprocess.PIPE, check=True, text=True).stderr.split("Overall")[-1]
        peak = float(re.search(r"Peak level dB: ([-\d.]+)", analysis).group(1))
        rms = float(re.search(r"RMS level dB: ([-\d.]+)", analysis).group(1))
        require(peak < 0 and -30 < rms < -15, f"Check listening level of {song.name}")
        peaks.append(peak)
        levels.append(rms)
    print(f"{len(songs)} stereo tracks, {total:.1f} seconds, peak {max(peaks):.2f} dBFS, "
          f"RMS {min(levels):.2f} to {max(levels):.2f} dBFS")


if __name__ == "__main__":
    check_album()
