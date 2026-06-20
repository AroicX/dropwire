# DropWire Signaling Protocol

All messages are JSON over WebSocket.

## Client to Server

```json
{ "type": "create_room", "payload": { "deviceName": "Safari on macOS" } }
```

```json
{ "type": "join_room", "payload": { "roomCode": "AB7K92", "deviceName": "Chrome on Android" } }
```

```json
{ "type": "signal", "to": "device-id", "payload": { "kind": "offer", "data": {} } }
```

```json
{
  "type": "file_request",
  "to": "device-id",
  "payload": {
    "files": [{ "id": "file-id", "name": "file.pdf", "size": 1234, "type": "application/pdf" }]
  }
}
```

```json
{ "type": "file_response", "to": "device-id", "payload": { "accepted": true } }
```

## Server to Client

```json
{ "type": "room_created", "payload": { "roomCode": "AB7K92", "deviceId": "..." } }
```

```json
{ "type": "room_joined", "payload": { "roomCode": "AB7K92", "deviceId": "..." } }
```

```json
{ "type": "room_update", "payload": { "devices": [{ "id": "...", "name": "Safari on macOS" }] } }
```

```json
{ "type": "error", "payload": { "message": "Room is full" } }
```

Peer-directed messages are relayed by the server with `from` set to the sender device id.

## HTTP Config

The frontend reads local network config from:

```json
{ "lanOrigin": "http://192.168.1.64:5173" }
```

This value is used for room links and QR codes so mobile devices do not receive `localhost` URLs.
