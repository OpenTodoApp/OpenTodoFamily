// Package push sends a short message to one browser, encrypted so that the push service in between cannot read it: Web
// Push as in RFC 8291 and RFC 8292, with the standard library only. The encryption follows OpenTodo's internal/push.
package push

import (
	"bytes"
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/hkdf"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

// Target is where a browser wants its messages, as it says it.
type Target struct {
	Endpoint string `json:"endpoint"`
	P256DH   string `json:"p256dh"`
	Auth     string `json:"auth"`
}

// inboxPrefix starts the endpoint of an app on a phone or tablet, which reads its notices from the home's server
// instead of being sent them (OpenSpec change app-shells, design D2).
const inboxPrefix = "inbox:"

// IsInbox says whether a target is an app's inbox rather than a browser's push service. Its id is the app's own random
// text, 16 to 64 letters, digits, "-" or "_".
func IsInbox(t Target) bool {
	id, ok := strings.CutPrefix(t.Endpoint, inboxPrefix)
	if !ok || len(id) < 16 || len(id) > 64 {
		return false
	}
	return !strings.ContainsFunc(id, func(r rune) bool {
		return !(r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z' || r >= '0' && r <= '9' || r == '-' || r == '_')
	})
}

// Message is what to send. Topic, of 24 bytes or fewer, replaces an older one of the same kind that has not arrived yet.
type Message struct {
	Body  []byte
	Topic string
	Keep  time.Duration // how long the push service tries to deliver it
}

var (
	// ErrGone says that the browser no longer wants messages there.
	ErrGone = errors.New("the browser has ended this subscription")
	// ErrTarget says that a target is not one of a browser we know.
	ErrTarget = errors.New("not the push service of a known browser")
)

var enc = base64.RawURLEncoding

// Sender signs with one key and sends.
type Sender struct {
	key    *ecdsa.PrivateKey
	Client *http.Client
	Now    func() time.Time
	// Allowed says which addresses may be called. Tests replace it.
	Allowed func(*url.URL) bool
}

// contact is who a push service can turn to. It is the project, so that it does not learn the home's address from it.
const contact = "https://github.com/OpenTodoApp/OpenTodoFamily"

// NewKey makes a signing key, as text.
func NewKey() (string, error) {
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return "", err
	}
	raw, err := key.Bytes()
	return enc.EncodeToString(raw), err
}

// NewSender reads a key that NewKey made.
func NewSender(key string, now func() time.Time) (*Sender, error) {
	raw, err := enc.DecodeString(key)
	if err != nil {
		return nil, err
	}
	parsed, err := ecdsa.ParseRawPrivateKey(elliptic.P256(), raw)
	if err != nil {
		return nil, err
	}
	return &Sender{key: parsed, Now: now, Allowed: known, Client: &http.Client{
		Timeout:       10 * time.Second,
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}, nil
}

// PublicKey is what a browser needs to accept messages from this sender only.
func (s *Sender) PublicKey() string {
	raw, err := s.key.PublicKey.Bytes()
	if err != nil {
		panic(err) // the key was checked when it was read
	}
	return enc.EncodeToString(raw)
}

// known allows the services of Google (also used by other Chromium browsers), Mozilla, Apple and Microsoft.
func known(u *url.URL) bool {
	host := strings.ToLower(u.Host) // with its port, so that another port is refused
	return u.Scheme == "https" && u.User == nil &&
		(host == "fcm.googleapis.com" || host == "updates.push.services.mozilla.com" ||
			strings.HasSuffix(host, ".push.apple.com") || strings.HasSuffix(host, ".notify.windows.com"))
}

func (s *Sender) read(t Target) (endpoint *url.URL, public, auth []byte, err error) {
	endpoint, err = url.Parse(t.Endpoint)
	if err != nil || !s.Allowed(endpoint) {
		return nil, nil, nil, ErrTarget
	}
	public, err1 := enc.DecodeString(strings.TrimRight(t.P256DH, "="))
	auth, err2 := enc.DecodeString(strings.TrimRight(t.Auth, "="))
	if err1 != nil || err2 != nil || len(auth) != 16 {
		return nil, nil, nil, ErrTarget
	}
	if _, err := ecdh.P256().NewPublicKey(public); err != nil {
		return nil, nil, nil, ErrTarget
	}
	return endpoint, public, auth, nil
}

// Send delivers m to the browser's push service. It returns ErrGone when the target should be forgotten.
func (s *Sender) Send(ctx context.Context, t Target, m Message) error {
	endpoint, public, auth, err := s.read(t)
	if err != nil {
		return err
	}
	once, err := ecdh.P256().GenerateKey(rand.Reader)
	if err != nil {
		return err
	}
	salt := make([]byte, 16)
	_, _ = rand.Read(salt) // never fails
	body, err := encrypt(m.Body, public, auth, once, salt)
	if err != nil {
		return err
	}
	signed, err := s.authorization(endpoint)
	if err != nil {
		return err
	}
	r, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint.String(), bytes.NewReader(body))
	if err != nil {
		return ErrTarget
	}
	r.Header.Set("Content-Type", "application/octet-stream")
	r.Header.Set("Content-Encoding", "aes128gcm")
	r.Header.Set("TTL", strconv.Itoa(int(m.Keep/time.Second)))
	r.Header.Set("Urgency", "high")                            // a sleeping phone gets the others much later
	r.Header.Set("Topic", enc.EncodeToString([]byte(m.Topic))) // Apple refuses one that is not base64url, such as "hello"
	r.Header.Set("Authorization", signed)
	answer, err := s.Client.Do(r)
	if err != nil {
		var where *url.Error
		if errors.As(err, &where) {
			err = where.Err // the address is the browser's secret, and would end in the log
		}
		return fmt.Errorf("the push service does not answer: %w", err)
	}
	defer func() { _ = answer.Body.Close() }()
	said, _ := io.ReadAll(io.LimitReader(answer.Body, 4096))
	switch {
	case answer.StatusCode == http.StatusNotFound || answer.StatusCode == http.StatusGone:
		return ErrGone
	case answer.StatusCode/100 != 2:
		return fmt.Errorf("the push service at %s answers %s%s", endpoint.Host, answer.Status, reason(said))
	}
	return nil
}

// reason finds why Apple refused, such as BadWebPushTopic, for the log. Anything but one plain word is left out.
func reason(said []byte) string {
	var in struct {
		Reason string `json:"reason"`
	}
	if json.Unmarshal(said, &in) != nil || in.Reason == "" || len(in.Reason) > 40 ||
		strings.ContainsFunc(in.Reason, func(r rune) bool { return !(r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z') }) {
		return ""
	}
	return ": " + in.Reason
}

const recordSize = 4096

// encrypt makes the one record of RFC 8291. once and salt must never be used again.
func encrypt(text, public, auth []byte, once *ecdh.PrivateKey, salt []byte) ([]byte, error) {
	if len(text) > recordSize-17 {
		return nil, errors.New("the message is too long")
	}
	theirs, err := ecdh.P256().NewPublicKey(public)
	if err != nil {
		return nil, err
	}
	shared, err := once.ECDH(theirs)
	if err != nil {
		return nil, err
	}
	ours := once.PublicKey().Bytes()
	secret, err1 := hkdf.Key(sha256.New, shared, auth, "WebPush: info\x00"+string(public)+string(ours), 32)
	key, err2 := hkdf.Key(sha256.New, secret, salt, "Content-Encoding: aes128gcm\x00", 16)
	nonce, err3 := hkdf.Key(sha256.New, secret, salt, "Content-Encoding: nonce\x00", 12)
	if err := errors.Join(err1, err2, err3); err != nil {
		return nil, err
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	aead, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	head := binary.BigEndian.AppendUint32(bytes.Clone(salt), recordSize)
	head = append(append(head, byte(len(ours))), ours...)
	return aead.Seal(head, nonce, append(bytes.Clone(text), 2), nil), nil // 2 ends the last record
}

// authorization signs that this sender writes to that push service, for the next hours.
func (s *Sender) authorization(endpoint *url.URL) (string, error) {
	claims, err := json.Marshal(map[string]any{
		"aud": endpoint.Scheme + "://" + endpoint.Host, "exp": s.Now().Add(12 * time.Hour).Unix(), "sub": contact,
	})
	if err != nil {
		return "", err
	}
	text := enc.EncodeToString([]byte(`{"typ":"JWT","alg":"ES256"}`)) + "." + enc.EncodeToString(claims)
	sum := sha256.Sum256([]byte(text))
	a, b, err := ecdsa.Sign(rand.Reader, s.key, sum[:])
	if err != nil {
		return "", err
	}
	signature := make([]byte, 64)
	a.FillBytes(signature[:32])
	b.FillBytes(signature[32:])
	return "vapid t=" + text + "." + enc.EncodeToString(signature) + ", k=" + s.PublicKey(), nil
}
