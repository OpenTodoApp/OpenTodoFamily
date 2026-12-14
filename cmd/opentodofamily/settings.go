package main

import (
	"errors"
	"fmt"
	"net"
	"net/url"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

type settings struct {
	openTodoURL, openTodoLink, publicURL *url.URL
	dataDir, keyPath, addr, setupCode    string
}

// readSettings reads the OTF_ variables through getenv and names every one that is wrong.
func readSettings(getenv func(string) string) (settings, error) {
	or := func(value, otherwise string) string {
		if value == "" {
			return otherwise
		}
		return value
	}
	optional := func(name string) (*url.URL, error) {
		if getenv(name) == "" {
			return nil, nil
		}
		u, err := opentodo.ParseAddress(getenv(name))
		if err != nil {
			return nil, fmt.Errorf("%s %w", name, err)
		}
		return u, nil
	}
	openTodo, err1 := optional("OTF_OPENTODO_URL") // else the app asks for it
	link, err4 := optional("OTF_OPENTODO_LINK")
	public, err2 := optional("OTF_PUBLIC_URL") // else it is where the home is connected
	s := settings{
		openTodoURL: openTodo, openTodoLink: link, publicURL: public,
		dataDir: or(getenv("OTF_DATA_DIR"), "/data"), keyPath: getenv("OTF_SECRET_KEY_FILE"), addr: or(getenv("OTF_ADDR"), ":8080"),
		setupCode: strings.TrimSpace(getenv("OTF_SETUP_CODE")),
	}
	var err3 error
	if _, _, err := net.SplitHostPort(s.addr); err != nil {
		err3 = fmt.Errorf("OTF_ADDR must look like :8080, not %q", s.addr)
	}
	var err5 error
	if n := len(strings.NewReplacer("-", "", " ", "").Replace(s.setupCode)); n > 0 && n < 12 {
		err5 = errors.New("OTF_SETUP_CODE must have 12 characters or more, besides - and spaces; leave it out to get one in the log")
	}
	return s, errors.Join(err1, err2, err3, err4, err5)
}
