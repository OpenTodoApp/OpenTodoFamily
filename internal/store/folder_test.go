package store

import (
	"os"
	"strings"
	"testing"
)

func TestAFolderOfSomeoneElseIsExplained(t *testing.T) {
	if os.Getuid() == 0 {
		t.Skip("root may write anywhere")
	}
	dir := t.TempDir()
	if err := os.Chmod(dir, 0o500); err != nil {
		t.Fatal(err)
	}
	_, _, err := Open(t.Context(), dir, "")
	if err == nil || !strings.Contains(err.Error(), "sudo chown -R") || !strings.Contains(err.Error(), dir) {
		t.Error(err)
	}
}
