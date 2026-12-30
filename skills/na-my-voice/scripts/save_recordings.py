"""Turn downloaded recorder data back into audio files.

python3 -I save_recordings.py OUT_DIR HEADS_FILE PARTS_FILE [PARTS_FILE ...]

HEADS_FILE is the saved db_list answer for data/users/<id>.
Each PARTS_FILE is the saved db_list answer for one recording's parts, in the same order as the recordings in HEADS_FILE.
"""
import base64, json, pathlib, re, sys

EXT = {"audio/webm": "webm", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/wav": "wav", "audio/x-wav": "wav", "audio/aac": "aac"}


def rows(path):
    return [json.loads(x) for x in pathlib.Path(path).read_text().splitlines() if x.strip().startswith("{") and '"data"' in x]


def main(out, heads_file, *part_files):
    heads = [r["data"] for r in rows(heads_file) if r["data"].get("parts")]
    if len(heads) != len(part_files):
        sys.exit(f"{len(heads)} recordings but {len(part_files)} parts files")
    folder = pathlib.Path(out)
    folder.mkdir(parents=True, exist_ok=True)
    for h, f in zip(heads, part_files):
        found = rows(f)
        parts = sorted((r for r in found if r["id"].isdigit()), key=lambda r: int(r["id"]))
        audio = base64.b64decode("".join(p["data"]["data"] for p in parts))
        if len(audio) != h["bytes"]:
            sys.exit(f"{f}: {len(audio)} bytes, expected {h['bytes']}. The parts are incomplete or in the wrong order.")
        slug = re.sub(r"[^a-z0-9]+", "-", h["text"].lower()).strip("-")[:40].rstrip("-") or "recording"
        ext = EXT.get(h["mime"].split(";")[0], "audio")
        path = folder / f"{int(h['order']):02d}-{slug}.{ext}"
        path.write_bytes(audio)
        print(f"{path}\t{h['duration']} s\t{h['text']}")
        if h.get("srt"):
            path.with_suffix(".srt").write_text(h["srt"], encoding="utf-8")
            print(f"{path.with_suffix('.srt')}\tcaptions")
        first = h.get("original")  # sent along with a cleaned or changed one: the recording as it was spoken
        if first:
            raw = sorted((r for r in found if r["id"].startswith("original-")), key=lambda r: int(r["id"][9:]))
            audio = base64.b64decode("".join(p["data"]["data"] for p in raw))
            if len(audio) != first["bytes"]:
                sys.exit(f"{f}: the original recording is incomplete.")
            path = folder / f"{int(h['order']):02d}-{slug}-original.{EXT.get(first['mime'].split(';')[0], 'audio')}"
            path.write_bytes(audio)
            print(f"{path}\toriginal")


if __name__ == "__main__":
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
