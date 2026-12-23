package push

import (
	"context"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"math/big"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"
)

func raw(t *testing.T, s string) []byte {
	t.Helper()
	b, err := enc.DecodeString(s)
	if err != nil {
		t.Fatal(err)
	}
	return b
}

// The worked example in appendix A of RFC 8291.
const (
	theirKey = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4"
	theirs   = "BTBZMqHH6r4Tts7J_aSIgg"
)

func TestTheExampleOfTheStandard(t *testing.T) {
	once, err := ecdh.P256().NewPrivateKey(raw(t, "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"))
	if err != nil {
		t.Fatal(err)
	}
	got, err := encrypt([]byte("When I grow up, I want to be a watermelon"), raw(t, theirKey), raw(t, theirs), once, raw(t, "DGv6ra1nlYgDCS1FRnbzlw"))
	if err != nil {
		t.Fatal(err)
	}
	const want = "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN"
	if enc.EncodeToString(got) != want {
		t.Errorf("%s", enc.EncodeToString(got))
	}
}

func sender(t *testing.T) *Sender {
	t.Helper()
	key, err := NewKey()
	if err != nil {
		t.Fatal(err)
	}
	s, err := NewSender(key, func() time.Time { return time.Unix(1_800_000_000, 0) })
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func TestSend(t *testing.T) {
	s := sender(t)
	var got http.Header
	status := http.StatusCreated
	service := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		got = r.Header
		w.Header().Set("Location", "/elsewhere")
		w.WriteHeader(status)
	}))
	target := Target{service.URL + "/secret-path", theirKey, theirs}
	send := func() error {
		return s.Send(context.Background(), target, Message{Body: []byte("hello"), Topic: "daily", Keep: time.Hour})
	}
	if err := send(); !errors.Is(err, ErrTarget) || got != nil {
		t.Fatal("it called an unknown address", err)
	}
	s.Allowed = func(*url.URL) bool { return true }
	if err := send(); err != nil {
		t.Fatal(err)
	}
	if got.Get("TTL") != "3600" || string(raw(t, got.Get("Topic"))) != "daily" || got.Get("Content-Encoding") != "aes128gcm" {
		t.Error(got)
	}

	token, key, _ := strings.Cut(strings.TrimPrefix(got.Get("Authorization"), "vapid t="), ", k=")
	if key != s.PublicKey() {
		t.Error("another key", key)
	}
	parts := strings.Split(token, ".")
	var claims struct {
		Aud, Sub string
		Exp      int64
	}
	if err := json.Unmarshal(raw(t, parts[1]), &claims); err != nil {
		t.Fatal(err)
	}
	if claims.Aud != service.URL || claims.Sub != contact || claims.Exp != 1_800_000_000+12*3600 {
		t.Errorf("%+v", claims)
	}
	public, err := ecdsa.ParseUncompressedPublicKey(elliptic.P256(), raw(t, key))
	if err != nil {
		t.Fatal(err)
	}
	sum, signature := sha256.Sum256([]byte(parts[0]+"."+parts[1])), raw(t, parts[2])
	if !ecdsa.Verify(public, sum[:], new(big.Int).SetBytes(signature[:32]), new(big.Int).SetBytes(signature[32:])) {
		t.Error("the signature is wrong")
	}

	for code, gone := range map[int]bool{404: true, 410: true, 403: false, 500: false, 302: false} {
		status = code
		if err := send(); err == nil || errors.Is(err, ErrGone) != gone {
			t.Error(code, err)
		}
	}
	service.Close()
	if err := send(); err == nil || strings.Contains(err.Error(), "secret-path") {
		t.Error("the browser's address is in the error:", err)
	}
}

// Apple reads the topic as base64url and answers 400 BadWebPushTopic to one that is not, such as "hello".
func TestAppleAcceptsTheTopic(t *testing.T) {
	s := sender(t)
	s.Allowed = func(*url.URL) bool { return true }
	answer := `{"reason":"BadWebPushTopic"}`
	service := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		topic := r.Header.Get("Topic")
		if _, err := enc.DecodeString(topic); err != nil || len(topic) > 32 {
			w.WriteHeader(http.StatusBadRequest)
			_, _ = w.Write([]byte(answer))
			return
		}
		w.WriteHeader(http.StatusCreated)
	}))
	defer service.Close()
	send := func(topic string) error {
		return s.Send(context.Background(), Target{service.URL, theirKey, theirs}, Message{Topic: topic})
	}
	for _, topic := range []string{"hello", "asked", "answered", "daily", "birthday"} {
		if err := send(topic); err != nil {
			t.Error(topic, err)
		}
	}
	long := strings.Repeat("x", 25)
	if err := send(long); err == nil || !strings.HasSuffix(err.Error(), "400 Bad Request: BadWebPushTopic") {
		t.Error("the log does not say why:", err)
	}
	answer = `{"reason":"see https://example.com/secret"}`
	if err := send(long); err == nil || !strings.HasSuffix(err.Error(), "400 Bad Request") {
		t.Error("the log repeats what it was told:", err)
	}
}

func TestOnlyKnownPushServices(t *testing.T) {
	s := sender(t)
	for address, allowed := range map[string]bool{
		"https://fcm.googleapis.com/fcm/send/x":               true,
		"https://updates.push.services.mozilla.com/wpush/v2/": true,
		"https://web.push.apple.com/x":                        true,
		"https://wns2-par02p.notify.windows.com/w/?token=x":   true,
		"http://fcm.googleapis.com/x":                         false,
		"https://fcm.googleapis.com:8443/x":                   false,
		"https://fcm.googleapis.com@192.168.1.1/x":            false,
		"https://me@fcm.googleapis.com/x":                     false,
		"https://evilpush.apple.com.example.com/x":            false,
		"https://xpush.apple.com/x":                           false,
		"https://192.168.1.1/x":                               false,
		"https://localhost/x":                                 false,
		"":                                                    false,
	} {
		if _, _, _, err := s.read(Target{address, theirKey, theirs}); (err == nil) != allowed {
			t.Error(address, err)
		}
	}
	for _, bad := range []Target{{P256DH: "AAAA", Auth: theirs}, {P256DH: theirKey, Auth: "AAAA"}, {P256DH: "?", Auth: "?"}} {
		bad.Endpoint = "https://web.push.apple.com/x"
		if _, _, _, err := s.read(bad); !errors.Is(err, ErrTarget) {
			t.Error(bad, err)
		}
	}
}

func TestIsInbox(t *testing.T) {
	for endpoint, want := range map[string]bool{
		"inbox:0123456789abcdef":                    true,
		"inbox:" + strings.Repeat("a", 64):          true,
		"inbox:" + strings.Repeat("a", 65):          false,
		"inbox:short":                               false,
		"inbox:0123456789abcde/":                    false,
		"https://fcm.googleapis.com/inbox:01234567": false,
		"": false,
	} {
		if got := IsInbox(Target{Endpoint: endpoint}); got != want {
			t.Errorf("%q: %v", endpoint, got)
		}
	}
}
