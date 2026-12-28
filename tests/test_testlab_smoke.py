"""Provider policy and strict script regression tests; no gcloud/account access."""
import json
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch

from tools import testlab_smoke as smoke


class Routing(unittest.TestCase):
    def test_real_assertion_failure_never_falls_back(self):
        for message in (
            "matrix-abcdef; assertion failed",
            "quota exceeded",
            "billing must be enabled",
        ):
            with self.subTest(message=message):
                self.assertEqual(smoke.route(10, message), "failed")

    def test_confirmed_quota_before_submission(self):
        self.assertEqual(smoke.route(1, "Cloud Testing API quota exceeded"), "fallback")
        self.assertEqual(smoke.route(1, "status=RESOURCE_EXHAUSTED"), "fallback")
        self.assertEqual(smoke.route(1, "Billing must be enabled for storage"), "fallback")
        self.assertEqual(smoke.route(1, "matrix-abcdef; quota exceeded"), "failed")

    def test_documented_device_infrastructure(self):
        self.assertEqual(smoke.route(18, ""), "fallback")
        self.assertEqual(smoke.route(20, "matrix-abcdef"), "fallback")

    def test_other_errors_fail_closed(self):
        for status in (1, 2, 15, 19, 127):
            with self.subTest(status=status):
                self.assertEqual(smoke.route(status, "unexpected error"), "failed")
        self.assertEqual(smoke.route(0, "no matrix id returned"), "failed")
        self.assertEqual(smoke.route(0, "matrix-abc123 succeeded"), "passed")


class StrictScript(unittest.TestCase):
    def test_strict_header_and_exact_action_list(self):
        text = smoke.render_robo_script()
        self.assertTrue(text.startswith('"roboscript": '))
        header, end = json.JSONDecoder().raw_decode(text[len('"roboscript": '):])
        self.assertTrue(header["executionMode"]["strict"])
        self.assertTrue(header["postscript"]["terminate"])
        actions = json.loads(text[len('"roboscript": ') + end:])
        self.assertEqual(actions, smoke.robo_actions())
        self.assertNotIn("ALL_ELEMENTS_IGNORED", text)
        self.assertNotIn("RANDOM", text)

    def test_preserve_tablet_offline_restart_and_favourites(self):
        actions = smoke.robo_actions()
        commands = [action["command"] for action in actions if "command" in action]
        self.assertIn("wm size 800x1280", commands)
        self.assertIn("wm density 160", commands)
        self.assertIn("svc wifi disable", commands)
        self.assertIn("svc data disable", commands)
        self.assertIn("input keyevent KEYCODE_HOME", commands)
        self.assertEqual(commands.count(f"am force-stop {smoke.PACKAGE}"), 3)
        self.assertEqual(commands.count(f"am start -W {smoke.ACTIVITY}"), 4)
        self.assertEqual(commands.count(f"pidof {smoke.PACKAGE}"), 4)
        names = [action.get("description", "") for action in actions]
        flow = [
            "Suggest a dish", "Add dish to plate", "Taste or drink from the plate",
            "Open food book", "Favourite tasted food", "Filter to favourites",
            "Favourite appears in filtered book", "Restart after saving favourite: force-stop",
            "Reopen food book", "Favourite survives force-stop and restart",
        ]
        indices = [names.index(name) for name in flow]
        self.assertEqual(indices, sorted(indices))
        self.assertEqual(actions[indices[-1]]["eventType"], "ASSERTION")


class Preflight(unittest.TestCase):
    def test_untrusted_auth_does_not_call_google(self):
        with patch.dict("os.environ", {}, clear=True), patch.object(smoke, "gcloud") as call:
            self.assertEqual(smoke.main(), 0)
            call.assert_not_called()

    def test_billing_unknown_or_enabled_never_submits(self):
        for billing in ({}, {"billingEnabled": True}, {"billingEnabled": "false"}):
            with self.subTest(billing=billing), patch.dict(
                "os.environ", {
                    "FTL_AUTH_READY": "true", "FTL_PROJECT_ID": "fixture",
                    "FTL_DEVICE_MODEL": "virtual", "FTL_DEVICE_VERSION": "35",
                }, clear=True,
            ), patch.object(Path, "is_file", return_value=True), patch.object(
                smoke, "gcloud",
                return_value=subprocess.CompletedProcess([], 0, json.dumps(billing), ""),
            ) as call:
                self.assertEqual(smoke.main(), 0)
                self.assertEqual(call.call_count, 1)
                self.assertEqual(call.call_args.args[:3], ("billing", "projects", "describe"))

    def test_physical_device_never_submits(self):
        with patch.dict(
            "os.environ", {
                "FTL_AUTH_READY": "true", "FTL_PROJECT_ID": "fixture",
                "FTL_DEVICE_MODEL": "physical", "FTL_DEVICE_VERSION": "35",
            }, clear=True,
        ), patch.object(Path, "is_file", return_value=True), patch.object(
            smoke, "gcloud", side_effect=[
                subprocess.CompletedProcess([], 0, '{"billingEnabled":false}', ""),
                subprocess.CompletedProcess([], 0, '{"form":"PHYSICAL","supportedVersionIds":["35"]}', ""),
            ],
        ) as call:
            self.assertEqual(smoke.main(), 0)
            self.assertEqual(call.call_count, 2)

if __name__ == "__main__":
    unittest.main()
