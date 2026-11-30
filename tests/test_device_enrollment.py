import base64
import contextlib
import io
import unittest

from device_enrollment import ed25519_public_key, ed25519_sign, enroll_device


class Ed25519CompatibilityTests(unittest.TestCase):
    def test_rfc8032_empty_message_vector(self):
        seed = bytes.fromhex(
            "9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60"
        )
        self.assertEqual(
            ed25519_public_key(seed).hex(),
            "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a",
        )
        self.assertEqual(
            ed25519_sign(seed, b"").hex(),
            "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555"
            "fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b",
        )

    def test_seed_length_is_checked(self):
        with self.assertRaises(ValueError):
            ed25519_public_key(b"short")
        with self.assertRaises(ValueError):
            ed25519_sign(b"short", b"message")

    def test_full_enrollment_waits_for_owner_and_claims_token(self):
        seed = bytes(range(32))
        calls = []
        status_checks = iter([
            (200, {"status": "pending"}),
            (200, {"status": "approved", "challenge": "claim-challenge"}),
        ])

        def fake_http(path, payload=None, token=None):
            calls.append((path, payload, token))
            if path == "/agent/enroll/start":
                self.assertEqual(payload["public_key"], __import__("device_enrollment").b64url(ed25519_public_key(seed)))
                return 200, {"enrollment_id": "enroll-123", "challenge": "start-challenge"}
            if path == "/agent/enroll/complete":
                proof = base64.urlsafe_b64decode(payload["signature"] + "==")
                self.assertEqual(len(proof), 64)
                return 200, {"ok": True}
            if path == "/agent/enroll/status":
                return next(status_checks)
            if path == "/agent/enroll/claim":
                proof = base64.urlsafe_b64decode(payload["signature"] + "==")
                self.assertEqual(len(proof), 64)
                return 200, {"device_id": "dev123", "device_token": "a" * 64}
            raise AssertionError(path)

        saved = []
        with contextlib.redirect_stdout(io.StringIO()):
            token = enroll_device(fake_http, lambda: seed, saved.append, "linux", "legacy-device-token")
        self.assertEqual(token, "a" * 64)
        self.assertEqual(saved, [])
        self.assertEqual(calls[0][1].get("public_key"), __import__("device_enrollment").b64url(ed25519_public_key(seed)))
        self.assertEqual(calls[0][2], "legacy-device-token")
        self.assertTrue(all(x[2] is None for x in calls[1:]))
        self.assertEqual(
            [x[0] for x in calls],
            ["/agent/enroll/start", "/agent/enroll/complete",
             "/agent/enroll/status", "/agent/enroll/status", "/agent/enroll/claim"],
        )


if __name__ == "__main__":
    unittest.main()
