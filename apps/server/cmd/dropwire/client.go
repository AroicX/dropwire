package main

import (
	"encoding/json"
	"log"
	"net/http"
	"time"

	"github.com/gorilla/websocket"
)

func (h *hub) handleWS(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("upgrade failed: %v", err)
		return
	}

	c := &client{
		id:   newID(),
		conn: conn,
		send: make(chan message, 16),
	}

	go c.writePump()
	c.readPump(h)
}

func (c *client) readPump(h *hub) {
	defer func() {
		h.removeClient(c)
		close(c.send)
		_ = c.conn.Close()
	}()

	c.conn.SetReadLimit(1 << 20)
	for {
		var msg message
		if err := c.conn.ReadJSON(&msg); err != nil {
			return
		}
		h.recordMessage(msg.Type)

		switch msg.Type {
		case "register_device":
			var payload registerPayload
			if err := json.Unmarshal(msg.Payload, &payload); err != nil {
				c.sendError("Invalid device registration")
				continue
			}
			h.registerClient(c, payload.DeviceName)
		case "create_room":
			var payload createPayload
			if err := json.Unmarshal(msg.Payload, &payload); err != nil {
				c.sendError("Invalid create room request")
				continue
			}
			h.createRoom(c, payload.DeviceName)
		case "join_room":
			var payload joinPayload
			if err := json.Unmarshal(msg.Payload, &payload); err != nil {
				c.sendError("Invalid join room request")
				continue
			}
			h.joinRoom(c, payload.RoomCode, payload.DeviceName)
		case "signal", "file_request", "file_response", "transfer_cancelled", "invite_request", "invite_response":
			if msg.Type == "invite_response" {
				var payload map[string]bool
				if err := json.Unmarshal(msg.Payload, &payload); err == nil && payload["accepted"] {
					h.acceptInvite(c, msg.To)
					continue
				}
			}
			h.relay(c, msg)
		default:
			c.sendError("Unknown message type")
		}
	}
}

func (c *client) writePump() {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case msg, ok := <-c.send:
			if !ok {
				_ = c.conn.WriteMessage(websocket.CloseMessage, nil)
				return
			}
			if err := c.conn.WriteJSON(msg); err != nil {
				return
			}
		case <-ticker.C:
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

func (c *client) sendError(text string) {
	c.send <- payloadMessage("error", map[string]string{"message": text})
}
