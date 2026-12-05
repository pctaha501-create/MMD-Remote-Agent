import os
import stat
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

from linux_agent_core import config, journal
from linux_agent_core.executor import execute
from linux_agent_core.transport import http_json

@unittest.skipUnless(sys.platform.startswith("linux"), "Linux Bash and filesystem semantics are required")
class LinuxV3Tests(unittest.TestCase):
    def test_command_runner_returns_output_and_exit_code(self):
        output, code = execute("printf 'hello'; exit 7")
        self.assertIn("hello", output)
        self.assertEqual(code, 7)

    def test_timeout_is_reported(self):
        output, code = execute("sleep 2", timeout=0.01)
        self.assertEqual(code, 124)
        self.assertIn("timed out", output)

    def test_pending_result_is_private_and_acknowledgeable(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with mock.patch.object(config, "CONFIG_DIR", root), \
                 mock.patch.object(config, "PENDING_FILE", root / "pending-result.json"):
                value = {"id":"job-1", "output":"done", "exit_code":0}
                journal.save_pending(value)
                self.assertEqual(journal.pending(), value)
                self.assertEqual(stat.S_IMODE((root / "pending-result.json").stat().st_mode), 0o600)
                journal.clear_pending()
                self.assertIsNone(journal.pending())

    def test_interrupted_command_is_not_replayed(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with mock.patch.object(config, "CONFIG_DIR", root), \
                 mock.patch.object(config, "ACTIVE_FILE", root / "active.json"), \
                 mock.patch.object(config, "PENDING_FILE", root / "pending.json"):
                journal.begin("job-2")
                self.assertTrue(journal.recover_interrupted())
                recovered = journal.pending()
                self.assertEqual(recovered["exit_code"], 125)
                self.assertIn("NOT run again", recovered["output"])
                self.assertFalse((root / "active.json").exists())

    def test_transport_stops_after_bounded_network_retries(self):
        with mock.patch("linux_agent_core.transport.urllib.request.urlopen", side_effect=ConnectionResetError("reset")) as call, \
             mock.patch("linux_agent_core.transport.time.sleep"):
            with self.assertRaises(ConnectionError):
                http_json("/agent/result", payload={"id":"job-3"})
        self.assertEqual(call.call_count, 3)

    def test_refused_result_is_set_aside_and_reported(self):
        from linux_agent_core import runtime
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with mock.patch.object(config, "CONFIG_DIR", root), \
                 mock.patch.object(config, "ACTIVE_FILE", root / "active.json"), \
                 mock.patch.object(config, "PENDING_FILE", root / "pending.json"), \
                 mock.patch.object(runtime, "http_json", side_effect=[(403, {"error":"blocked"}), (200, {"ok":True})]) as call:
                journal.save_pending({"id":"job-4", "output":"secret output", "exit_code":0})
                self.assertTrue(runtime.deliver("token"))
                self.assertIsNone(journal.pending())
                self.assertEqual(len(list(root.glob("rejected-result-*.json"))), 1)
                self.assertNotIn("secret output", call.call_args.kwargs["payload"]["output"])

    def test_timeout_kills_child_processes(self):
        started = time.monotonic()
        output, code = execute("echo hi; sleep 30; true", timeout=1)
        self.assertEqual(code, 124)
        self.assertIn("hi", output)
        self.assertLess(time.monotonic() - started, 8)

    def test_reset_upload_falls_back_to_shorter_output(self):
        from linux_agent_core import runtime
        def gateway(path, payload=None, **_kwargs):
            if len(payload["output"]) > 4000:
                raise ConnectionError("reset")
            return 200, {"ok":True}
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with mock.patch.object(config, "CONFIG_DIR", root), \
                 mock.patch.object(config, "ACTIVE_FILE", root / "active.json"), \
                 mock.patch.object(config, "PENDING_FILE", root / "pending.json"), \
                 mock.patch.object(runtime, "http_json", side_effect=gateway) as call:
                journal.save_pending({"id":"job-5", "output":"x" * 28000 + "END", "exit_code":0})
                self.assertTrue(runtime.deliver("token"))
                self.assertTrue(call.call_args.kwargs["payload"]["output"].endswith("END"))
                self.assertEqual(len(list(root.glob("full-result-*.json"))), 1)
                self.assertIsNone(journal.pending())

    def test_result_is_kept_when_every_upload_fails(self):
        from linux_agent_core import runtime
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with mock.patch.object(config, "CONFIG_DIR", root), \
                 mock.patch.object(config, "PENDING_FILE", root / "pending.json"), \
                 mock.patch.object(runtime, "http_json", side_effect=ConnectionError("offline")):
                value = {"id":"job-6", "output":"x" * 28000, "exit_code":0}
                journal.save_pending(value)
                with self.assertRaises(ConnectionError):
                    runtime.deliver("token")
                self.assertEqual(journal.pending(), value)

if __name__ == "__main__":
    unittest.main()
