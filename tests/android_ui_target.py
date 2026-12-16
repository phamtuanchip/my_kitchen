"""Find/press an accessibility target in the Android emulator without screen coordinates."""
import argparse
import re
import subprocess
import time
import xml.etree.ElementTree as ET


def adb(*args):
    return subprocess.run(["adb", *args], check=True, capture_output=True, timeout=18).stdout


def find_bounds(pattern):
    remote_xml = "/sdcard/kitchen-smoke.xml"
    adb("shell", "rm", "-f", remote_xml)
    adb("shell", "uiautomator", "dump", remote_xml)
    hier = ET.fromstring(adb("exec-out", "cat", remote_xml))
    for node in hier.iter("node"):
        if not any(pattern.fullmatch(node.get(field, "")) for field in ("text", "content-desc")):
            continue
        numbers = [int(n) for n in re.findall(r"-?\d+", node.get("bounds", ""))]
        if len(numbers) != 4:
            continue
        x1, y1, x2, y2 = numbers
        if x1 < x2 and y1 < y2:
            return (x1 + x2) // 2, (y1 + y2) // 2
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("label", help="Regexp matched against full Android UI label")
    parser.add_argument("--tap", action="store_true")
    args = parser.parse_args()
    pattern = re.compile(args.label)
    for _ in range(8):
        try:
            bounds = find_bounds(pattern)
            if bounds:
                if args.tap:
                    adb("shell", "input", "tap", *map(str, bounds))
                print(f"Android UI {'tapped' if args.tap else 'found'}: {args.label}", flush=True)
                return
        except (ET.ParseError, subprocess.CalledProcessError, subprocess.TimeoutExpired):
            pass
        time.sleep(.5)
    raise SystemExit(f"Android UI target not found: {args.label}")


if __name__ == "__main__":
    main()
