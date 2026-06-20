# Contributing to DropWire

Thanks for helping improve DropWire. The project is still early, so small, focused pull requests are easiest to review and merge.

## Development Setup

Install dependencies:

```sh
npm install
```

Run both the web app and server:

```sh
./bin/dropwire
```

Or run them separately:

```sh
npm run dev
go run ./apps/server/cmd/dropwire
```

## Checks Before Opening a Pull Request

Run the frontend build:

```sh
npm run build
```

Run the Go tests:

```sh
go test ./apps/server/...
```

If your change affects mobile, please test at least one phone browser using the LAN URL printed by the CLI.

## Project Guidelines

- Keep the server as a signaling coordinator. Do not add server-side file persistence unless the project direction changes.
- Use WebSocket for signaling and WebRTC DataChannel for file bytes.
- Keep rooms and server state in memory for the MVP.
- Favor small components and services over large files with many responsibilities.
- Preserve mobile usability on iOS and Android browsers.
- Add clear user-facing errors for connection, room, and transfer failures.
- Avoid adding dependencies unless they remove meaningful complexity.

## Pull Request Checklist

- Describe what changed and why.
- Include screenshots or a short screen recording for UI changes.
- Mention browser/device coverage for transfer changes.
- Confirm `npm run build` passes.
- Confirm `go test ./apps/server/...` passes.
- Keep generated drafts, local screenshots, and blog assets out of commits.

## Good First Areas

- Better transfer error states
- More accessible controls and focus states
- TURN relay support behind configuration
- Additional browser compatibility testing
- Improved transfer cancellation handling
- End-to-end tests for room and signaling flows

## Reporting Issues

When filing a bug, include:

- Device and browser versions
- Whether both devices were on the same Wi-Fi network
- Room size and file size
- Steps to reproduce
- Any server or CLI logs that look relevant
