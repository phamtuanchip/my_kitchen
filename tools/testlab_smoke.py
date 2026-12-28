"""Run one strict Bếp Mây smoke test on an unbilled virtual Test Lab device.

Exit success with fallback=true only for preflight unavailability or a confirmed
quota/unsupported-device/infrastructure result. An application failure never
triggers the emulator route. The caller enforces the final device gate.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

APK = Path("dist/Bep-May-ASMR.apk")
PACKAGE = "vn.edu.fiveminutes.bepmay"
ACTIVITY = f"{PACKAGE}/vn.bepmay.asmr.MainActivity"
READY = r"^(Nhóm món|Nếm thử|Gian bếp|Food groups|Taste|Kitchen)$"
SUGGEST = r"^(Gợi ý món( cho Mây)?|Suggest)$"
PLATE = r"^(Bỏ vào đĩa|Add to plate)$"
TASTE = r"^((Nếm|Uống) thử|Taste|Drink)$"
BOOK = r"^(Sổ món( đã nếm)?|Food book)$"
FAV = r"^(Yêu thích: .+|Favourite: .+)$"
FILTER = r"^(★ Yêu thích|Yêu thích|★ Favourites|Favourites)$"
SAVED = r"^(Bỏ yêu thích: .+|Remove favourite: .+)$"
MATRIX = re.compile(r"\bmatrix-[a-zA-Z0-9][a-zA-Z0-9_-]*\b")
NO_BILLING = re.compile(r"billing.{0,100}(?:must be enabled|not enabled|disabled|is required)|enable.{0,100}billing", re.IGNORECASE)
QUOTA = re.compile(
    r"resource[_ ]exhausted|quota.{0,100}(?:exceed|exhaust|reached|limit)|"
    r"(?:exceed|exhaust|reached).{0,100}quota|daily testing limit",
    re.IGNORECASE,
)


def shell(command, description, expected=None):
    action = {"eventType": "ADB_SHELL_COMMAND", "command": command, "description": description}
    if expected is not None:
        action["expectedOutputRegex"] = expected
    return action


def wait(ms=3000):
    return {"eventType": "WAIT", "delayTime": ms}


def click(pattern, description, field="textRegex"):
    return {
        "eventType": "VIEW_CLICKED",
        "description": description,
        "elementDescriptors": [{field: pattern}],
    }


def assertion(pattern, description, field="textRegex"):
    return {
        "eventType": "ASSERTION",
        "description": description,
        "contextDescriptor": {
            "condition": "element_present",
            "elementDescriptors": [{field: pattern}],
        },
    }


def launch(label, stop=False):
    actions = []
    if stop:
        actions.append(shell(f"am force-stop {PACKAGE}", f"{label}: force-stop"))
    actions.extend([
        shell(f"am start -W {ACTIVITY}", f"{label}: launch", r"(?s).*Status: ok.*"),
        wait(7000),
        {"eventType": "ASSERTION", "description": f"{label}: foreground",
         "contextDescriptor": {"condition": "app_under_test_shown"}},
        assertion(READY, f"{label}: kitchen controls are visible"),
        shell(f"pidof {PACKAGE}", f"{label}: process exists", r"(?s)\s*\d+(?:\s+\d+)*\s*"),
    ])
    return actions


def robo_actions():
    # The same user-visible checks as tests/android_ui_target.py in the original
    # workflow. Strict scripting is intentional: no random crawl or skip-on-miss.
    actions = [
        shell("settings put secure immersive_mode_confirmations confirmed", "Dismiss system immersive tutorial"),
        shell("settings put global window_animation_scale 0", "Disable window animations"),
        shell("settings put global transition_animation_scale 0", "Disable transition animations"),
        shell("settings put global animator_duration_scale 0", "Disable animator animations"),
        shell("wm size 800x1280", "Set tablet display size"),
        shell("wm density 160", "Set tablet display density"),
        wait(2500),
        shell("wm size", "Verify tablet display size", r"(?s).*Override size: 800x1280.*"),
        shell("wm density", "Verify tablet density", r"(?s).*Override density: 160.*"),
        shell("svc wifi disable", "Disable Wi-Fi before offline launch"),
        shell("svc data disable", "Disable mobile data before offline launch"),
        wait(2500),
        shell("settings get global wifi_on", "Verify offline Wi-Fi", r"\s*0\s*"),
        shell("settings get global mobile_data", "Verify offline mobile data", r"\s*0\s*"),
    ]
    actions += launch("Offline cold start", stop=True)
    actions += [shell("input keyevent KEYCODE_HOME", "Background the game"), wait()]
    actions += launch("Resume")
    actions += launch("Cold restart", stop=True)
    actions += [
        click(SUGGEST, "Suggest a dish"),
        click(PLATE, "Add dish to plate"),
        click(TASTE, "Taste or drink from the plate"),
        wait(),
        click(BOOK, "Open food book"),
        click(FAV, "Favourite tasted food", "contentDescriptionRegex"),
        click(FILTER, "Filter to favourites"),
        assertion(SAVED, "Favourite appears in filtered book", "contentDescriptionRegex"),
    ]
    actions += launch("Restart after saving favourite", stop=True)
    actions += [
        click(BOOK, "Reopen food book"),
        assertion(SAVED, "Favourite survives force-stop and restart", "contentDescriptionRegex"),
        # These are ephemeral device settings, not app/user data.
        shell("svc wifi enable", "Restore virtual device Wi-Fi after offline test"),
        shell("svc data enable", "Restore virtual device mobile data"),
    ]
    return actions


def render_robo_script():
    # Google Robo script reference: optional roboscript header followed by array.
    header = {"executionMode": {"strict": True, "notify": False},
              "postscript": {"terminate": True}}
    return '"roboscript": ' + json.dumps(header) + "\n" + json.dumps(
        robo_actions(), ensure_ascii=False, indent=2
    ) + "\n"


def route(exit_code, output):
    """Map documented Test Lab CLI outcomes; unknown failures fail closed."""
    if exit_code == 0:
        return "passed" if MATRIX.search(output) else "failed"
    if exit_code == 10:  # assertion/test failure always wins
        return "failed"
    if exit_code in (18, 20):  # unsupported test environment / infrastructure
        return "fallback"
    # No automatic retry/fallback after an ambiguous submission. A confirmed
    # quota rejection with no issued matrix has not run an app test.
    if exit_code == 1 and not MATRIX.search(output) and (QUOTA.search(output) or NO_BILLING.search(output)):
        return "fallback"
    return "failed"


def gcloud(*args):
    return subprocess.run(
        ["gcloud", *args], text=True, encoding="utf-8", errors="replace",
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False,
    )


def read_json(result):
    if result.returncode != 0:
        return None
    try:
        return json.loads(result.stdout)
    except (TypeError, ValueError):
        return None


def record(outcome, detail, elapsed, matrix="not created"):
    fallback = outcome == "fallback"
    lines = (
        f"Provider: Firebase Test Lab; result: {outcome}; matrix: {matrix}; "
        f"duration: {elapsed:.1f}s.\n{detail}"
    )
    print(lines, flush=True)
    if summary := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(summary, "a", encoding="utf-8") as stream:
            stream.write(lines + "\n\n")
    if output := os.environ.get("GITHUB_OUTPUT"):
        with open(output, "a", encoding="utf-8") as stream:
            stream.write(f"fallback={'true' if fallback else 'false'}\n")
    return 1 if outcome == "failed" else 0


def main():
    start = time.monotonic()

    def finish(outcome, detail, matrix="not created"):
        return record(outcome, detail, time.monotonic() - start, matrix)

    project = os.environ.get("FTL_PROJECT_ID", "")
    model = os.environ.get("FTL_DEVICE_MODEL", "")
    version = os.environ.get("FTL_DEVICE_VERSION", "")
    if os.environ.get("FTL_AUTH_READY") != "true" or not project or not model or version != "35":
        return finish("fallback", "Cloud authentication/configuration not ready; no test submitted.")
    if not APK.is_file():
        return finish("failed", "Expected smoke-test APK is missing.")

    # Do not run on a billed or unknown project. This is read-only and never
    # links/enables billing. The service account must be able to inspect this.
    billing = read_json(gcloud("billing", "projects", "describe", project,
                               "--project", project, "--format=json", "--quiet"))
    if not isinstance(billing, dict) or billing.get("billingEnabled") is not False:
        return finish("fallback", "Project is billed or billing state unverified; no test submitted.")
    device = read_json(gcloud("firebase", "test", "android", "models", "describe", model,
                              "--project", project, "--format=json", "--quiet"))
    if not isinstance(device, dict) or device.get("form") != "VIRTUAL" or version not in [
        str(item) for item in device.get("supportedVersionIds", [])
    ]:
        return finish("fallback", "Verified virtual Android 15 model unavailable; no test submitted.")

    # One matrix, one device, no automatic retries, and no real-user sign-in.
    with tempfile.TemporaryDirectory(prefix="kitchen-testlab-") as directory:
        script = Path(directory) / "kitchen-smoke.robo"
        script.write_text(render_robo_script(), encoding="utf-8")
        result = gcloud(
            "firebase", "test", "android", "run",
            "--project", project, "--type", "robo", "--app", str(APK),
            "--robo-script", str(script), "--device",
            f"model={model},version={version},locale=en,orientation=landscape",
            "--timeout", "8m", "--num-flaky-test-attempts=0",
            "--no-auto-google-login", "--quiet",
        )
    output = result.stdout + "\n" + result.stderr
    # gcloud prints the matrix ID in its progress/result URL. Only print the
    # stable ID and outcome here; credentials or raw API messages are not logged.
    match = MATRIX.search(output)
    outcome = route(result.returncode, output)
    reason = {
        "passed": "All strict scripted device assertions passed.",
        "fallback": "Confirmed Spark quota/billing limitation, unsupported device or Test Lab infrastructure; GitHub emulator may run.",
        "failed": "Device assertion failure or unclassified/ambiguous Test Lab error; no emulator fallback.",
    }[outcome]
    return finish(outcome, f"{reason} gcloud exit code: {result.returncode}.",
                  match.group() if match else "not confirmed")


if __name__ == "__main__":
    raise SystemExit(main())
