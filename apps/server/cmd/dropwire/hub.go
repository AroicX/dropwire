package main

import (
	"encoding/json"
	"strings"
	"time"
)

func newHub() *hub {
	return &hub{
		started: time.Now(),
		clients: map[string]*client{},
		rooms:   map[string]*room{},
	}
}

func (h *hub) registerClient(c *client, deviceName string) {
	h.mu.Lock()
	defer h.mu.Unlock()

	c.name = cleanDeviceName(deviceName)
	h.clients[c.id] = c
	c.send <- payloadMessage("device_registered", map[string]string{"deviceId": c.id})
	h.broadcastRadarLocked()
}

func (h *hub) recordMessage(messageType string) {
	h.mu.Lock()
	defer h.mu.Unlock()

	h.messages++
	if messageType == "invite_request" {
		h.invites++
	}
}

func (h *hub) createRoom(c *client, deviceName string) {
	h.mu.Lock()
	defer h.mu.Unlock()

	h.detachLocked(c)

	code := h.newRoomCodeLocked()
	r := &room{
		code:    code,
		devices: map[string]*client{},
	}
	h.rooms[code] = r
	h.addClientLocked(r, c, deviceName)

	c.send <- payloadMessage("room_created", map[string]string{
		"roomCode": code,
		"deviceId": c.id,
	})
	h.broadcastRoomLocked(r)
	h.broadcastRadarLocked()
}

func (h *hub) joinRoom(c *client, code string, deviceName string) {
	h.mu.Lock()
	defer h.mu.Unlock()

	code = strings.ToUpper(strings.TrimSpace(code))
	r, ok := h.rooms[code]
	if !ok {
		c.sendError("Room not found")
		return
	}
	if len(r.devices) >= maxDevicesPerRoom {
		c.sendError("Room is full")
		return
	}

	h.detachLocked(c)
	h.addClientLocked(r, c, deviceName)

	c.send <- payloadMessage("room_joined", map[string]string{
		"roomCode": code,
		"deviceId": c.id,
	})
	h.broadcastRoomLocked(r)
	h.broadcastRadarLocked()
}

func (h *hub) relay(c *client, msg message) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if msg.Type == "invite_request" || msg.Type == "invite_response" {
		h.relayToClientLocked(c, msg)
		return
	}

	if !c.registered || c.roomCode == "" {
		c.sendError("Join a room before sending messages")
		return
	}
	r, ok := h.rooms[c.roomCode]
	if !ok {
		c.sendError("Room not found")
		return
	}
	target, ok := r.devices[msg.To]
	if !ok {
		c.sendError("Recipient not found")
		return
	}

	msg.From = c.id
	msg.To = ""
	select {
	case target.send <- msg:
	default:
		c.sendError("Recipient is unavailable")
	}
}

func (h *hub) relayToClientLocked(c *client, msg message) {
	target, ok := h.clients[msg.To]
	if !ok {
		c.sendError("Device is no longer online")
		return
	}

	msg.From = c.id
	msg.To = ""
	select {
	case target.send <- msg:
	default:
		c.sendError("Device is unavailable")
	}
}

func (h *hub) acceptInvite(c *client, inviterID string) {
	h.mu.Lock()
	defer h.mu.Unlock()

	inviter, ok := h.clients[inviterID]
	if !ok {
		c.sendError("Inviting device is no longer online")
		return
	}

	h.detachLocked(c)
	h.detachLocked(inviter)

	code := h.newRoomCodeLocked()
	r := &room{code: code, devices: map[string]*client{}}
	h.rooms[code] = r
	h.addClientLocked(r, inviter, inviter.name)
	h.addClientLocked(r, c, c.name)

	for _, participant := range []*client{inviter, c} {
		participant.send <- payloadMessage("room_joined", map[string]string{
			"roomCode": code,
			"deviceId": participant.id,
		})
	}
	h.broadcastRoomLocked(r)
	h.broadcastRadarLocked()
}

func (h *hub) removeClient(c *client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	delete(h.clients, c.id)
	h.detachLocked(c)
	h.broadcastRadarLocked()
}

func (h *hub) detachLocked(c *client) {
	if !c.registered || c.roomCode == "" {
		return
	}

	r, ok := h.rooms[c.roomCode]
	if !ok {
		c.registered = false
		c.roomCode = ""
		return
	}

	delete(r.devices, c.id)
	c.registered = false
	c.roomCode = ""

	if len(r.devices) > 0 {
		h.broadcastRoomLocked(r)
	}
}

func (h *hub) addClientLocked(r *room, c *client, deviceName string) {
	c.name = cleanDeviceName(deviceName)
	c.roomCode = r.code
	c.registered = true
	r.devices[c.id] = c
}

func (h *hub) broadcastRoomLocked(r *room) {
	devices := make([]deviceView, 0, len(r.devices))
	for _, d := range r.devices {
		devices = append(devices, deviceView{ID: d.id, Name: d.name})
	}

	msg := payloadMessage("room_update", map[string][]deviceView{"devices": devices})
	for _, d := range r.devices {
		select {
		case d.send <- msg:
		default:
		}
	}
}

func (h *hub) broadcastRadarLocked() {
	devices := make([]deviceView, 0, len(h.clients))
	for _, c := range h.clients {
		if c.name == "" {
			continue
		}
		devices = append(devices, deviceView{ID: c.id, Name: c.name})
	}

	msg := payloadMessage("radar_update", map[string][]deviceView{"devices": devices})
	for _, c := range h.clients {
		select {
		case c.send <- msg:
		default:
		}
	}
}

func (h *hub) stats() map[string]any {
	h.mu.Lock()
	defer h.mu.Unlock()

	rooms := make([]map[string]any, 0, len(h.rooms))
	for _, room := range h.rooms {
		rooms = append(rooms, map[string]any{
			"code":    room.code,
			"devices": len(room.devices),
		})
	}

	devices := make([]deviceView, 0, len(h.clients))
	for _, client := range h.clients {
		if client.name != "" {
			devices = append(devices, deviceView{ID: client.id, Name: client.name})
		}
	}

	return map[string]any{
		"uptimeSeconds": int(time.Since(h.started).Seconds()),
		"clients":       len(h.clients),
		"rooms":         rooms,
		"devices":       devices,
		"messages":      h.messages,
		"invites":       h.invites,
	}
}

func (h *hub) newRoomCodeLocked() string {
	for {
		code := roomCode()
		if _, exists := h.rooms[code]; !exists {
			return code
		}
	}
}

func payloadMessage(kind string, payload any) message {
	data, _ := json.Marshal(payload)
	return message{Type: kind, Payload: data}
}

func cleanDeviceName(name string) string {
	name = strings.TrimSpace(name)
	if name == "" {
		return "Unknown device"
	}
	if len(name) > 48 {
		return name[:48]
	}
	return name
}
