# MMD Remote Agent

Cross-platform Windows and Linux agents for the private MCP gateway. Windows retains its existing Python and Go implementations. Linux is a modular Python client. Both connect to the same HTTPS gateway and device-enrollment protocol.

- Website: https://ssh.the-end.shop/
- MCP endpoint: https://ssh.the-end.shop/mcp
- Authentication: OAuth 2.1 Authorization Code + PKCE (S256)
- Device identity: per-device Ed25519 key pair
- Commands: PowerShell on Windows, Bash on Linux

## First connection

1. Start the agent on the computer you want to connect.
2. The agent creates a local Ed25519 key pair and collects read-only identity details.
3. Sign in to https://ssh.the-end.shop/ as the owner.
4. Open Manage and approve new devices (or /admin/enrollments).
5. Review and approve the device identity.
6. The agent claims its device credential and stores it locally.

A device cannot receive commands or results until its cryptographic proof is verified and the owner approves it.

## Windows

Python 3.10+ is required. The Windows Python agent remains main.py:

    python main.py

Or build the native Go agent:

    go build -o mmd-remote-agent.exe .
    .\\mmd-remote-agent.exe

Windows credentials remain protected with DPAPI.

## Linux (Ubuntu / Kali)

Python 3.10+ and Bash are required. No third-party Python packages are needed.

    python3 linux_agent.py

Request a fresh owner-approved enrollment:

    python3 linux_agent.py --pair

The Linux implementation is split into focused modules:

- linux_agent_core/config.py — private credential storage and atomic writes
- linux_agent_core/transport.py — bounded-retry HTTPS JSON transport
- linux_agent_core/approval.py — explicit local approval
- linux_agent_core/executor.py — bounded Bash execution
- linux_agent_core/journal.py — crash-safe active-job journal and result outbox
- linux_agent_core/runtime.py — enrollment, polling, approvals and lifecycle

Existing Linux credentials are preserved under ~/.config/mmd-remote-agent/. The directory is mode 0700; credential, key and journal files are mode 0600.

### Result delivery and recovery

A completed command result is written atomically to a durable local outbox and is retained until the gateway acknowledges it. The agent uses bounded per-request retries, then backs off and retries the outbox without polling a new command.

Before Bash starts, the agent records the active job. If the agent or machine restarts while a command is in progress, the next startup records an unknown outcome and does not execute that command again. This avoids silently repeating commands with side effects. Review the job before manually deciding whether it should be reissued.

## Command approval

Commands require explicit approval unless a limited local auto-approval quota has deliberately been enabled for that run.

    python3 linux_agent.py --auto-approval 5

The quota resets when the process restarts. Do not enable it unless you understand that it approves every incoming command until the quota is exhausted.

Linux commands run through Bash. Windows commands run through PowerShell. The agent makes outbound HTTPS requests only; it does not open an inbound SSH server or firewall port.

## MCP client setup

Use https://ssh.the-end.shop/mcp and connect through the client's standard OAuth sign-in flow. Do not copy or share device credentials manually.

Cloud-built packages are published as artifacts on successful GitHub Actions runs.