package main

import (
	"context"
	"errors"
	"fmt"
	"net"
	"net/netip"
	"net/url"
	"strings"
)

type settings struct {
	openTodoURL, publicURL *url.URL
	dataDir, keyPath, addr string
}

// readSettings reads the OTF_ variables through getenv and names every one that is wrong.
func readSettings(getenv func(string) string) (settings, error) {
	or := func(value, otherwise string) string {
		if value == "" {
			return otherwise
		}
		return value
	}
	openTodo, err1 := address("OTF_OPENTODO_URL", getenv("OTF_OPENTODO_URL"), "the address of your OpenTodo server")
	public, err2 := address("OTF_PUBLIC_URL", getenv("OTF_PUBLIC_URL"), "the address people open this app at")
	s := settings{
		openTodoURL: openTodo, publicURL: public,
		dataDir: or(getenv("OTF_DATA_DIR"), "/data"), keyPath: getenv("OTF_SECRET_KEY_FILE"), addr: or(getenv("OTF_ADDR"), ":8080"),
	}
	var err3 error
	if _, _, err := net.SplitHostPort(s.addr); err != nil {
		err3 = fmt.Errorf("OTF_ADDR must look like :8080, not %q", s.addr)
	}
	return s, errors.Join(err1, err2, err3)
}

func address(name, value, what string) (*url.URL, error) {
	if value == "" {
		return nil, fmt.Errorf("%s is missing: set it to %s, such as https://example.com", name, what)
	}
	u, err := url.Parse(strings.TrimRight(value, "/"))
	if err != nil || u.Host == "" || (u.Scheme != "https" && u.Scheme != "http") || u.User != nil || u.Path != "" || u.RawQuery != "" || u.Fragment != "" {
		return nil, fmt.Errorf("%s must be an address with nothing after the host, such as https://example.com", name)
	}
	return u, nil
}

// private says whether every address of host is inside the home or the machine, where http is acceptable.
func private(ctx context.Context, host string) (bool, error) {
	found, err := net.DefaultResolver.LookupNetIP(ctx, "ip", host)
	if err != nil {
		return false, err
	}
	tailscale := netip.MustParsePrefix("100.64.0.0/10")
	for _, ip := range found {
		ip = ip.Unmap()
		if !ip.IsPrivate() && !ip.IsLoopback() && !tailscale.Contains(ip) {
			return false, nil
		}
	}
	return true, nil
}
