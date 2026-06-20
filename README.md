# DropWire

DropWire is a local-first browser file transfer app for moving files between nearby devices without accounts, cloud storage, or app installs.

It is built for the everyday "send this from my laptop to my phone" flow:

- Open DropWire on one device.
- Create a room or use Radar to find another online device.
- Join from another browser with a room code or QR code.
- Pick one or more files.
- Accept the transfer on the receiving device.
- Download the files directly in the browser.

## Features

- Browser-to-browser file transfer with WebRTC DataChannel
- WebSocket signaling with a Go server
- Vue 3, Vite, and Tailwind CSS frontend
- Room code and QR-code joining
- Radar view for online DropWire devices connected to the same local server
- Up to 5 devices per room
- Multiple file selection
- Drag-and-drop upload area
- Per-file transfer progress
- Image/PDF/video/document previews where the browser supports them
- Local browser history with IndexedDB
- Light and dark mode
- Mobile-friendly layout for iOS and Android browsers
- One-command local CLI runner with a terminal dashboard

## Architecture

DropWire intentionally keeps file bytes out of the server.

The server coordinates:

- Device presence
- Room creation and joining
- Radar invites
- WebRTC offers, answers, and ICE candidates
- File request and accept/decline messages

The browsers handle:

- File selection and preview
- WebRTC peer connection setup
- DataChannel file streaming
- Transfer progress
- Downloads
- Local transfer history

```text
Browser A <---- WebRTC DataChannel ----> Browser B
     |                                           |
     +--------- WebSocket signaling ------------+
                    Go server
```

## Requirements

- Node.js 18 or newer
- npm 9 or newer
- Go 1.22 or newer
- Two devices on the same Wi-Fi network for phone-to-computer testing

WebRTC works best when both devices can reach each other on the local network. The MVP does not include a TURN relay, so some restrictive networks may block direct peer connections.

## Quick Start

Install dependencies:

```sh
npm install
```

Run the web app and signaling server together:

```sh
./bin/dropwire
```

Then open one of the URLs printed by the CLI:

- Local desktop: `http://localhost:5173`
- Phone or another device on Wi-Fi: `http://<your-lan-ip>:5173`

The CLI also prints the WebSocket URL, active rooms, connected devices, traffic counters, and recent logs.

## Run Services Manually

In one terminal, start the signaling server:

```sh
go run ./apps/server/cmd/dropwire
```

In another terminal, start the frontend:

```sh
npm run dev
```

The Vite dev server listens on `0.0.0.0` so phones on the same Wi-Fi network can open the LAN URL.

## Global CLI

For local development, you can link the command globally:

```sh
npm link
dropwire
```

If you do not want to use `npm link`, create a symlink in a user-writable bin directory:

```sh
mkdir -p "$HOME/.local/bin"
ln -s "$(pwd)/bin/dropwire" "$HOME/.local/bin/dropwire"
```

Make sure `~/.local/bin` is on your `PATH`:

```sh
export PATH="$HOME/.local/bin:$PATH"
```

## Phone Testing

1. Start DropWire with `./bin/dropwire`.
2. Open the LAN URL shown by the CLI on your phone.
3. Create a room on one device.
4. Scan the QR code or open `/join/<room-code>` on the second device.
5. Accept the incoming file transfer on the receiver.

Do not use `localhost` on a phone. On a phone, `localhost` points at the phone itself, not your Mac or development machine. DropWire reads the LAN IP from the server config and uses it for QR codes and join links.

## Common Scripts

```sh
npm run dev       # Start the web app only
npm run build     # Type-check and build the web app
npm run preview   # Preview the production web build
npm run server    # Start the Go signaling server
```

Run Go tests:

```sh
go test ./apps/server/...
```

## Repository Layout

```text
apps/
  server/         Go signaling server
  web/            Vue 3 frontend
bin/
  dropwire        Local CLI runner
docs/
  protocol.md     WebSocket and signaling protocol notes
```

## MVP Limits

- Maximum 5 devices per room
- Maximum 500 MB per file
- In-memory rooms only
- No user accounts
- No server-side file persistence
- No transfer resume
- No TURN relay yet
- Radar only detects devices that currently have DropWire open
- Browser-closed prompts require a future PWA push or native app approach

## Troubleshooting

If your phone cannot connect:

- Confirm both devices are on the same Wi-Fi network.
- Use the LAN URL printed by the CLI, not `localhost`.
- Allow local network access if your OS or browser asks for it.
- Check that ports `5173` and `8080` are not blocked by a firewall.
- Try Chrome or Safari on iOS and Chrome on Android.

If file selection does nothing on mobile:

- Refresh the page after the server is running.
- Confirm you are opening the LAN URL from the CLI.
- Try a smaller file first to verify the room and peer connection.

If transfers do not start:

- Make sure the receiver clicks Accept.
- Keep both browser tabs open during transfer.
- Try another Wi-Fi network if the current network blocks peer-to-peer traffic.

## Contributing

DropWire is intended to be an open-source project. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, coding guidelines, and pull request expectations.

## License

MIT. See [LICENSE](LICENSE).
