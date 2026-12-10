import tempfile
import unittest
from pathlib import Path
from unittest import mock

import agent_transport


class UploadResultTests(unittest.TestCase):
    def test_reset_large_upload_sends_shortened_output_and_keeps_full_copy(self):
        def gateway(path, payload=None, **_kw):
            if len(payload["output"]) > 4000:
                raise ConnectionError("reset")
            return 200, {"ok": True}
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(agent_transport, "http_json", side_effect=gateway):
            result = agent_transport.upload_result({"id": "j", "output": "x" * 28000 + "END", "exit_code": 0}, "t", tmp)
            self.assertEqual(result, "shortened")
            self.assertEqual(len(list(Path(tmp).glob("full-result-*.json"))), 1)

    def test_refused_result_is_saved(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(agent_transport, "http_json", return_value=(404, {})):
            self.assertEqual(agent_transport.upload_result({"id": "j", "output": "o", "exit_code": 0}, "t", tmp), "refused")
            self.assertEqual(len(list(Path(tmp).glob("rejected-result-*.json"))), 1)

    def test_unauthorized_or_offline_result_is_kept_for_retry(self):
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch.object(agent_transport, "http_json", return_value=(401, {})):
                self.assertEqual(agent_transport.upload_result({"id": "j", "output": "o", "exit_code": 0}, "t", tmp), "retry")
            with mock.patch.object(agent_transport, "http_json", side_effect=ConnectionError("offline")):
                self.assertEqual(agent_transport.upload_result({"id": "j", "output": "x" * 9000, "exit_code": 0}, "t", tmp), "retry")
            self.assertEqual(list(Path(tmp).iterdir()), [])

    def test_bounded_attempts_raise_instead_of_looping_forever(self):
        with mock.patch("agent_transport.urllib.request.urlopen", side_effect=ConnectionResetError("reset")) as call, \
             mock.patch("agent_transport.time.sleep"):
            with self.assertRaises(ConnectionError):
                agent_transport.http_json("/agent/result", payload={}, max_attempts=3)
        self.assertEqual(call.call_count, 3)


if __name__ == "__main__":
    unittest.main()
