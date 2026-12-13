package server

import (
	"net"
	"net/http"
	"net/netip"
	"strings"
	"sync"
	"time"
)

// limiter refuses an address after too many failed sign-ins within a minute.
type limiter struct {
	mu     sync.Mutex
	failed map[string][]time.Time
}

const (
	maxFailed    = 10
	failedWindow = time.Minute
)

// try counts an attempt as failed until forgive is called, so that many at once do not slip through. When the address
// has to wait, forgive is nil and wait says how long.
func (l *limiter) try(address string, now time.Time) (forgive func(), wait time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.failed == nil {
		l.failed = map[string][]time.Time{}
	}
	for a, times := range l.failed { // few entries: only addresses that failed within the last minute
		for len(times) > 0 && now.Sub(times[0]) >= failedWindow {
			times = times[1:]
		}
		if l.failed[a] = times; len(times) == 0 {
			delete(l.failed, a)
		}
	}
	times := l.failed[address]
	if len(times) >= maxFailed {
		return nil, failedWindow - now.Sub(times[0])
	}
	l.failed[address] = append(times, now)
	return func() {
		l.mu.Lock()
		defer l.mu.Unlock()
		for i, t := range l.failed[address] {
			if t.Equal(now) {
				l.failed[address] = append(l.failed[address][:i:i], l.failed[address][i+1:]...)
				return
			}
		}
	}, 0
}

// clientAddress is who asks. Behind a proxy on this machine or network it is the last address the proxy wrote down; an
// earlier one could be made up by the client. An IPv6 home has a whole /64, so that counts as one.
func clientAddress(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	ip, err := netip.ParseAddr(host)
	if err != nil {
		return host
	}
	if ip = ip.Unmap(); ip.IsLoopback() || ip.IsPrivate() {
		forwarded := strings.Split(strings.Join(r.Header.Values("X-Forwarded-For"), ","), ",")
		if last, err := netip.ParseAddr(strings.TrimSpace(forwarded[len(forwarded)-1])); err == nil {
			ip = last.Unmap()
		}
	}
	if ip.Is6() {
		if prefix, err := ip.Prefix(64); err == nil {
			return prefix.String()
		}
	}
	return ip.String()
}
