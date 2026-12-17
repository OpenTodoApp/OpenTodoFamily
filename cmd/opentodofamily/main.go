// Command opentodofamily serves the app of one household, on top of a workspace of an OpenTodo server.
package main

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/server"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
	"github.com/OpenTodoApp/OpenTodoFamily/web"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := run(ctx, os.Args[1:], os.Getenv); err != nil {
		fmt.Fprintln(os.Stderr, "opentodofamily:", err)
		stop()
		os.Exit(1)
	}
}

func run(ctx context.Context, args []string, getenv func(string) string) error {
	switch {
	case len(args) == 0:
		return serve(ctx, getenv)
	case len(args) == 1 && args[0] == "healthcheck":
		return healthcheck(ctx, getenv)
	default:
		return errors.New("usage: opentodofamily [healthcheck]")
	}
}

func serve(ctx context.Context, getenv func(string) string) error {
	set, err := readSettings(getenv)
	if err != nil {
		return err
	}
	log := slog.New(slog.NewTextHandler(os.Stderr, nil))
	fixed := set.openTodoURL != nil
	if fixed {
		if err := opentodo.CheckPlain(ctx, set.openTodoURL); err != nil {
			return fmt.Errorf("OTF_OPENTODO_URL %w", err)
		}
	}
	st, created, err := store.Open(ctx, set.dataDir, set.keyPath)
	if err != nil {
		return err
	}
	defer func() { _ = st.Close() }()
	if created {
		log.Warn("made a key for the stored tokens: do not keep secret.key in the same backup as family.db", "folder", set.dataDir)
	}

	if !fixed {
		if set.openTodoURL, err = st.OpenTodoAddress(ctx); err != nil {
			return err
		}
	}
	learned, err := st.PublicAddress(ctx)
	if err != nil {
		return err
	}
	if workspace, err := st.Workspace(ctx); err != nil {
		return err
	} else if workspace != "" && set.publicURL == nil && learned == nil {
		return errors.New("OTF_PUBLIC_URL is missing: set it to the address people open this app at, such as https://family.example.com")
	}
	people := "wherever the home is connected"
	if u := cmp.Or(set.publicURL, learned); u != nil {
		people = u.String()
	}
	if err := server.EnsureSetupToken(set.tokenFile); err != nil {
		return fmt.Errorf("setup token file: %w", err)
	}
	app := server.New(server.Config{PublicURL: set.publicURL, LearnedURL: learned, SetupCode: set.setupCode, OpenTodoURL: set.openTodoURL, AddressFixed: fixed, OpenTodoLink: set.openTodoLink, OpenTodoPort: set.openTodoPort, SetupTokenFile: set.tokenFile, Store: st, App: web.App(), Log: log, Now: time.Now})
	srv := &http.Server{
		Handler:           app,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		IdleTimeout:       2 * time.Minute,
		MaxHeaderBytes:    16 << 10,
		ErrorLog:          slog.NewLogLogger(log.Handler(), slog.LevelDebug),
	}
	listener, err := (&net.ListenConfig{}).Listen(ctx, "tcp", set.addr)
	if err != nil {
		return err
	}
	log.Info("ready", "address", people, "listening", listener.Addr().String())
	if err := app.LogSetupCode(ctx); err != nil {
		return err
	}
	srv.RegisterOnShutdown(app.Close)
	go app.Run(ctx)
	failed := make(chan error, 1)
	go func() { failed <- srv.Serve(listener) }()
	select {
	case err := <-failed:
		return err
	case <-ctx.Done():
	}
	grace, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	return srv.Shutdown(grace)
}

// healthcheck asks the server in the same container whether it is up; the image has no shell and no curl.
func healthcheck(ctx context.Context, getenv func(string) string) error {
	addr := getenv("OTF_ADDR")
	if addr == "" {
		addr = ":8080"
	}
	_, port, err := net.SplitHostPort(addr)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	r, err := http.NewRequestWithContext(ctx, http.MethodGet, "http://127.0.0.1:"+port+"/healthz", nil)
	if err != nil {
		return err
	}
	answer, err := http.DefaultClient.Do(r)
	if err != nil {
		return err
	}
	defer func() { _ = answer.Body.Close() }()
	if answer.StatusCode != http.StatusOK {
		return fmt.Errorf("the server answers %s", answer.Status)
	}
	return nil
}
