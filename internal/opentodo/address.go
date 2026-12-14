package opentodo

import (
	"context"
	"errors"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"strconv"
	"strings"
)

var (
	// ErrAddress says that an address has the wrong form.
	ErrAddress = errors.New("must be an address with nothing after the host, such as https://example.com")
	// ErrPlain says that passwords and tokens would cross the internet unprotected.
	ErrPlain = errors.New("must use https: passwords and tokens would cross the internet unprotected")
	// ErrOld says that the server is there and lacks what this app needs.
	ErrOld = errors.New("must be OpenTodo 1.18 or later")
)

// ParseAddress reads the address of a server, without a path.
func ParseAddress(value string) (*url.URL, error) {
	u, err := url.Parse(strings.TrimRight(strings.TrimSpace(value), "/"))
	if err != nil || u.Hostname() == "" || (u.Scheme != "https" && u.Scheme != "http") || u.User != nil || u.Path != "" || u.RawQuery != "" || u.Fragment != "" {
		return nil, ErrAddress
	}
	return u, nil
}

// CheckPlain refuses http to anywhere but the home's network or this machine. A name that does not resolve is let
// through: the two servers may start together.
func CheckPlain(ctx context.Context, u *url.URL) error {
	if u.Scheme == "https" {
		return nil
	}
	found, err := net.DefaultResolver.LookupNetIP(ctx, "ip", u.Hostname())
	if err != nil {
		return nil
	}
	tailscale := netip.MustParsePrefix("100.64.0.0/10")
	for _, ip := range found {
		ip = ip.Unmap()
		if !ip.IsPrivate() && !ip.IsLoopback() && !tailscale.Contains(ip) {
			return ErrPlain
		}
	}
	return nil
}

// Version asks the server which OpenTodo it is, such as "1.18.0". Later ones tell that only to someone with an account,
// and nobody else learns more than that it is an OpenTodo: the version is then empty.
func (c *Caller) Version(ctx context.Context) (string, error) {
	var got struct {
		Status  string
		Version *string
	}
	if _, err := c.do(ctx, http.MethodGet, "/health", nil, nil, &got); err != nil {
		return "", err
	}
	if got.Status != "ok" || got.Version == nil {
		return "", ErrUnreachable
	}
	return strings.TrimPrefix(*got.Version, "v"), nil
}

// CheckVersion refuses a version older than 1.18. One that is not a number, as of a development build, is accepted, and
// so is an empty one: those that tell it to everyone are 1.18 or older.
func CheckVersion(version string) error {
	parts := strings.SplitN(version, ".", 3)
	if len(parts) < 2 {
		return nil
	}
	major, err1 := strconv.Atoi(parts[0])
	minor, err2 := strconv.Atoi(parts[1])
	if err1 == nil && err2 == nil && (major < 1 || major == 1 && minor < 18) {
		return ErrOld
	}
	return nil
}
