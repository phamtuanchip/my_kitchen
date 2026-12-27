"""Add assets before zipalign, or verify the actual paths in a signed APK."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
VOICE = {"assets/voice/clips-en.js", *(f"assets/voice/en-{i}.ogg" for i in range(4)), "assets/voice/clips.js", *(f"assets/voice/may-{i}.ogg" for i in range(4))}


def package(apk, dex=None):
    assets = {p.relative_to(ROOT).as_posix(): p for p in sorted((ROOT / "assets").rglob("*"))
              if p.is_file() and not p.name.startswith(".")}
    if not VOICE <= assets.keys():
        raise ValueError("Incomplete voice bank")
    if dex:
        with ZipFile(apk, "a") as out:
            out.write(dex, "classes.dex", ZIP_STORED)
            for name, path in assets.items():
                method = ZIP_STORED if path.suffix in {".ogg", ".webp"} else ZIP_DEFLATED
                out.write(path, name, method)
    with ZipFile(apk) as src:
        # On Windows ZipInfo.filename silently changes backslashes to slashes.
        names = [item.orig_filename for item in src.infolist()]
        if any("\\" in name for name in names) or len(names) != len(set(names)):
            raise ValueError("APK contains backslashes or duplicate paths")
        if {n for n in names if n.startswith("assets/")} != assets.keys():
            raise ValueError("Packaged asset names differ from source")
        for name, path in assets.items():
            if src.read(name) != path.read_bytes():
                raise ValueError(f"Asset differs from source: {name}")
        print(f"Verified {len(assets)} APK assets including the voice index and eight banks")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("--dex", type=Path, help="Append dex and assets to an aapt2 resource APK")
    args = parser.parse_args()
    package(args.apk, args.dex)
