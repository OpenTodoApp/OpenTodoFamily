package server

import (
	"context"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func TestASetupThatNobodyFinishesIsClosed(t *testing.T) {
	ctx := context.Background()
	ot := opentodotest.Start(t)
	s, _ := newServerFor(t, ot.URL)
	at := time.Now()
	s.Now = func() time.Time { return at }
	setupCode, err := s.SetupCode(ctx)
	if err != nil {
		t.Fatal(err)
	}
	var started struct{ Setup string }
	decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode, "email": ot.Ari.Email, "password": opentodotest.Password})), &started)
	session := s.setup.open[started.Setup].signIn.Session
	s.endSetups(ctx)
	if _, err := session.Workspaces(ctx); err != nil || len(s.setup.open) != 1 {
		t.Fatal("closed too early", err)
	}
	at = at.Add(setupFor + time.Second)
	s.endSetups(ctx)
	if _, err := session.Workspaces(ctx); err == nil || len(s.setup.open) != 0 {
		t.Error("the owner's session is still open")
	}
}
