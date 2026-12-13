package store

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"os"
	"strings"
)

// Key encrypts the OpenTodo tokens. It lives in its own file, so that a copy of the database alone opens nothing.
type Key struct{ aead cipher.AEAD }

// ErrNoKey says that the key file does not exist.
var ErrNoKey = errors.New("the key file is missing")

const keyBytes = 32

func newKey(raw []byte) (*Key, error) {
	block, err := aes.NewCipher(raw)
	if err != nil {
		return nil, err
	}
	aead, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	return &Key{aead}, nil
}

// ReadKey reads the 64 hexadecimal characters in path.
func ReadKey(path string) (*Key, error) {
	text, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return nil, ErrNoKey
	}
	if err != nil {
		return nil, err
	}
	raw, err := hex.DecodeString(strings.TrimSpace(string(text)))
	if err != nil || len(raw) != keyBytes {
		return nil, fmt.Errorf("%s must hold 64 hexadecimal characters; make one with: openssl rand -hex 32", path)
	}
	return newKey(raw)
}

// CreateKey writes a new key that only the server's user can read. It never replaces a file.
func CreateKey(path string) (*Key, error) {
	raw := make([]byte, keyBytes)
	_, _ = rand.Read(raw) // never fails
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o600)
	if err != nil {
		return nil, err
	}
	_, err = f.WriteString(hex.EncodeToString(raw) + "\n")
	if err = errors.Join(err, f.Sync(), f.Close()); err != nil {
		return nil, err
	}
	return newKey(raw)
}

// seal encrypts text for one owner; what is sealed for one cannot be opened for another.
func (k *Key) seal(text, owner string) []byte {
	nonce := make([]byte, k.aead.NonceSize())
	_, _ = rand.Read(nonce)
	return k.aead.Seal(nonce, nonce, []byte(text), []byte(owner))
}

func (k *Key) open(sealed []byte, owner string) (string, error) {
	n := k.aead.NonceSize()
	if len(sealed) < n {
		return "", errors.New("sealed text is too short")
	}
	text, err := k.aead.Open(nil, sealed[:n], sealed[n:], []byte(owner))
	if err != nil {
		return "", errors.New("the key does not open this")
	}
	return string(text), nil
}
