package main

import (
	"encoding/json"
	"net/http"
	"os"
	"strings"

	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

func registerRoutes(mux *http.ServeMux, h *hub) {
	mux.HandleFunc("/ws", h.handleWS)
	mux.HandleFunc("/api/config", handleConfig)
	mux.HandleFunc("/api/stats", h.handleStats)
	mux.HandleFunc("/healthz", handleHealth)
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func handleHealth(w http.ResponseWriter, _ *http.Request) {
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte("ok"))
}

func (h *hub) handleStats(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(h.stats())
}

func handleConfig(w http.ResponseWriter, r *http.Request) {
	webPort := os.Getenv("WEB_PORT")
	if webPort == "" {
		webPort = "5173"
	}
	apiPort := os.Getenv("PORT")
	if apiPort == "" {
		apiPort = "8080"
	}

	host := localIP()
	if host == "" {
		host = r.Host
		if parts := strings.Split(host, ":"); len(parts) > 0 {
			host = parts[0]
		}
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]string{
		"lanOrigin": "http://" + host + ":" + webPort,
		"wsUrl":     "ws://" + host + ":" + apiPort + "/ws",
	})
}
