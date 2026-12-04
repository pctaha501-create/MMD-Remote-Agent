# MMD Remote Agent

Cross-platform Windows and Linux agents for the private MCP gateway. Both platforms share the same HTTPS transport and JSON protocol; shell execution and credential storage remain platform-specific.

- Website: https://ssh.the-end.shop/
- MCP endpoint: https://ssh.the-end.shop/mcp
- Authentication: OAuth 2.1 Authorization Code + PKCE (S256)
- Device identity: per-device Ed25519 key pair
- Commands: PowerShell on Windows, Bash on Linux

## First connection

1. Start the agent on the computer you want to connect.
2. The agent creates a local Ed25519 key pair and collects read-only identity details (OS, hostname, architecture, current OS user, and platform version).
3. Open https://ssh.the-end.shop/ and sign in with the owner password.
4. Open **Manage and approve new devices** (or visit /admin/enrollments).
5. Review the identity details and approve the device.
6. The agent receives its device credential over a signed challenge and stores it securely.

There are no pairing codes. A device cannot receive commands or results until its cryptographic proof is verified and the owner approves it. whoami and related probes describe the local OS account; the Ed25519 key and owner approval establish the device registration.

## Windows

Python 3.10+ is required; the agent uses only the Python standard library.

Open PowerShell as Administrator in this folder:

    python main.py

Or build and run the native Go agent (also uses Windows DPAPI):

    go build -o mmd-remote-agent.exe .
    .\\mmd-remote-agent.exe

The Python and Go device private keys and bearer credentials are protected with Windows DPAPI. To request a fresh owner approval, run:

    python main.py --pair

## Linux (Ubuntu / Kali)

Python 3.10+ is required; the agent uses only the Python standard library.

Run:

    python3 linux_agent.py

The private key and device token are stored under ~/.config/mmd-remote-agent/ with owner-only permissions (directory 0700, files 0600). Completed command results are also written to a private pending-result file and retained until the gateway acknowledges delivery. To request a fresh owner approval, run:

    python3 linux_agent.py --pair

## Command approval

After enrollment, every command requires one explicit approval unless the owner has deliberately enabled a limited auto-approval quota for that device.

- Linux commands run through Bash.
- Windows commands run through PowerShell.
- Commands are not executed while a device is pending or rejected.
- A local approval or dashboard approval is recorded before execution.
- Auto-approval is device-bound, quota-limited, and can be revoked in the dashboard.

Review the complete command before approving it. The agent makes outbound HTTPS requests only; it does not open an inbound SSH server or firewall port.

## Multiple devices and legacy connections

Each device has its own cryptographic identity, credential, command queue, and history. Connecting another computer does not remove existing devices.

Existing devices paired before cryptographic enrollment are upgraded in place the first time the updated agent starts. It authenticates the enrollment request with its saved device token, then the owner approves the new key. The existing device ID, pairing date, command history, and record are preserved; the bearer token is rotated only after approval.

## MCP client setup

Use the MCP endpoint:

    https://ssh.the-end.shop/mcp

Connect through the client's standard OAuth sign-in flow. The gateway advertises OAuth authorization-server and protected-resource metadata, registers public clients dynamically, and requires PKCE with S256. Do not copy or share device credentials manually.

Cloud-built packages are published as artifacts on each successful GitHub Actions run: Windows native Go executable, Windows Python package, and Linux Python package.

The MCP tools let an authorized client list devices, run a command on a selected device, and retrieve the final job result. When more than one device is online, always specify the exact device_id.
