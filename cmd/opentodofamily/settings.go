package main

import (
	"errors"
	"fmt"
	"net"
	"net/url"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

type settings struct {
	openTodoURL, openTodoLink, publicURL *url.URL
	dataDir, keyPath, addr               string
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
		return address(name, getenv(name), "")
	}
	openTodo, err1 := optional("OTF_OPENTODO_URL") // else the app asks for it
	link, err4 := optional("OTF_OPENTODO_LINK")
	public, err2 := address("OTF_PUBLIC_URL", getenv("OTF_PUBLIC_URL"), "the address people open this app at")
	s := settings{
		openTodoURL: openTodo, openTodoLink: link, publicURL: public,
		dataDir: or(getenv("OTF_DATA_DIR"), "/data"), keyPath: getenv("OTF_SECRET_KEY_FILE"), addr: or(getenv("OTF_ADDR"), ":8080"),
	}
	var err3 error
	if _, _, err := net.SplitHostPort(s.addr); err != nil {
		err3 = fmt.Errorf("OTF_ADDR must look like :8080, not %q", s.addr)
	}
	return s, errors.Join(err1, err2, err3, err4)
}

func address(name, value, what string) (*url.URL, error) {
	if value == "" {
		return nil, fmt.Errorf("%s is missing: set it to %s, such as https://example.com", name, what)
	}
	u, err := opentodo.ParseAddress(value)
	if err != nil {
		return nil, fmt.Errorf("%s %w", name, err)
	}
	return u, nil
}
