package main

import (
	"encoding/json"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

const maxDevicesPerRoom = 5

type message struct {
	Type    string          `json:"type"`
	To      string          `json:"to,omitempty"`
	From    string          `json:"from,omitempty"`
	Payload json.RawMessage `json:"payload,omitempty"`
}

type createPayload struct {
	DeviceName string `json:"deviceName"`
}

type joinPayload struct {
	RoomCode   string `json:"roomCode"`
	DeviceName string `json:"deviceName"`
}

type registerPayload struct {
	DeviceName string `json:"deviceName"`
}

type deviceView struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type client struct {
	id         string
	name       string
	roomCode   string
	conn       *websocket.Conn
	send       chan message
	registered bool
}

type room struct {
	code    string
	devices map[string]*client
}

type hub struct {
	mu       sync.Mutex
	started  time.Time
	messages uint64
	invites  uint64
	clients  map[string]*client
	rooms    map[string]*room
}
