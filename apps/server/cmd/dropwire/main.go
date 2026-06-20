package main

import (
	"log"
	"net/http"
	"os"
)

func main() {
	h := newHub()

	mux := http.NewServeMux()
	registerRoutes(mux, h)

	addr := ":8080"
	if port := os.Getenv("PORT"); port != "" {
		addr = ":" + port
	}

	log.Printf("DropWire signaling server listening on %s", addr)
	log.Fatal(http.ListenAndServe(addr, withCORS(mux)))
}
