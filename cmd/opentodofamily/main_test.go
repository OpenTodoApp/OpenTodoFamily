package main

import (
	"context"
	"net"
	"strings"
	"testing"
	"time"
)

func env(pairs ...string) func(string) string {
	m := map[string]string{"OTF_OPENTODO_URL": "http://127.0.0.1:1", "OTF_PUBLIC_URL": "https://family.example.com"}
	for i := 0; i < len(pairs); i += 2 {
		m[pairs[i]] = pairs[i+1]
	}
	return func(name string) string { return m[name] }
}

func TestWrongSettingsAreNamed(t *testing.T) {
	for name, values := range map[string][]string{
		"OTF_OPENTODO_LINK": {"todo.example.com"},
		"OTF_OPENTODO_URL":  {"todo.example.com", "ftp://x", "https://u:p@x", "https://x/path", "http://1.1.1.1"},
		"OTF_PUBLIC_URL":    {"family", "https://x?y=1"},
		"OTF_SETUP_CODE":    {"short", "1234-5678-90"},
		"OTF_ADDR":          {"8080"},
	} {
		for _, v := range values {
			err := run(context.Background(), nil, env("OTF_DATA_DIR", t.TempDir(), name, v))
			if err == nil || !strings.Contains(err.Error(), name) {
				t.Errorf("%s=%q: %v", name, v, err)
			}
		}
	}
}

func TestStartsAnswersAndStops(t *testing.T) {
	for name, address := range map[string]string{"with OpenTodo's address": "http://127.0.0.1:1", "without": ""} {
		t.Run(name, func(t *testing.T) { startAnswerStop(t, address) })
	}
}

func startAnswerStop(t *testing.T, openTodo string) {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	e := env("OTF_DATA_DIR", t.TempDir(), "OTF_ADDR", l.Addr().String(), "OTF_OPENTODO_URL", openTodo)
	_ = l.Close()
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan error, 1)
	go func() { done <- run(ctx, nil, e) }()
	for deadline := time.Now().Add(5 * time.Second); ; time.Sleep(20 * time.Millisecond) {
		err := run(ctx, []string{"healthcheck"}, e)
		if err == nil {
			break
		}
		if time.Now().After(deadline) {
			t.Fatal(err)
		}
	}
	cancel()
	if err := <-done; err != nil {
		t.Fatal("did not stop cleanly:", err)
	}
	if run(context.Background(), []string{"healthcheck"}, e) == nil {
		t.Error("healthy although stopped")
	}
}
