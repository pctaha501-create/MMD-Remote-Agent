import json
import sys
import unittest
from unittest import mock

import agent_transport


class _Response:
    status = 200

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def read(self, _limit):
        return b'{"ok":true}'


class AgentTransportTests(unittest.TestCase):
    def test_retry_rebuilds_request_after_connection_reset(self):
        requests = []

        def fake_urlopen(request, timeout):
            requests.append(request)
            if len(requests) == 1:
                raise ConnectionResetError(104, "Connection reset by peer")
            return _Response()

        with mock.patch("agent_transport.urllib.request.urlopen", side_effect=fake_urlopen), \
             mock.patch("agent_transport.time.sleep"):
            status, data = agent_transport.http_json(
                "/agent/result",
                payload={"id": "job-1", "output": "ok", "exit_code": 0},
                token="test-token",
            )

        self.assertEqual(status, 200)
        self.assertTrue(data["ok"])
        self.assertEqual(len(requests), 2)
        self.assertIsNot(requests[0], requests[1])
        self.assertEqual(requests[1].get_header("Connection"), "close")
        self.assertEqual(requests[1].get_header("Authorization"), "Bearer test-token")


@unittest.skipUnless(sys.platform.startswith("linux"), "Linux file permissions and termios are required")
class LinuxPendingResultTests(unittest.TestCase):
    def test_pending_result_is_private_and_survives_until_ack(self):
        import os
        import stat
        import tempfile
        from pathlib import Path
        import linux_agent

        payload = {"id": "job-1", "output": "finished", "exit_code": 0}
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "pending-result.json"
            with mock.patch.object(linux_agent, "CONFIG_DIR", Path(temp)), \
                 mock.patch.object(linux_agent, "PENDING_RESULT_FILE", path):
                linux_agent.save_pending_result(payload)
                self.assertEqual(linux_agent.load_pending_result(), payload)
                self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o600)
                with mock.patch.object(linux_agent, "http_json", return_value=(200, {"ok": True})):
                    self.assertTrue(linux_agent.deliver_pending_result("token"))
                self.assertFalse(path.exists())


if __name__ == "__main__":
    unittest.main()
