package store

import (
	"context"
	"encoding/json"
	"errors"
	"strconv"
	"time"
)

const (
	starsNameSetting = "stars name"
	starsWaitSetting = "stars wait for"
	holidaysSetting  = "holidays"
	schoolSetting    = "school days"
	rewardsSetting   = "rewards"
)

// kept reads a setting, or nothing when there is none.
func (s *Store) kept(ctx context.Context, name string) ([]byte, error) {
	v, err := s.setting(ctx, name)
	if errors.Is(err, ErrNotFound) {
		return nil, nil
	}
	return v, err
}

func (s *Store) keep(ctx context.Context, name string, value []byte) error {
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", name, value)
	return err
}

// StarsName is what the home calls its stars, or empty.
func (s *Store) StarsName(ctx context.Context) (string, error) {
	v, err := s.kept(ctx, starsNameSetting)
	return string(v), err
}

// SetStarsName keeps it.
func (s *Store) SetStarsName(ctx context.Context, name string) error {
	return s.keep(ctx, starsNameSetting, []byte(name))
}

// StarsWaitFor are the people whose stars wait for a yes.
func (s *Store) StarsWaitFor(ctx context.Context) (people []string, err error) {
	v, err := s.kept(ctx, starsWaitSetting)
	if err != nil || len(v) == 0 {
		return nil, err
	}
	err = json.Unmarshal(v, &people)
	return people, err
}

// SetStarsWaitFor keeps them.
func (s *Store) SetStarsWaitFor(ctx context.Context, people []string) error {
	v, err := json.Marshal(people)
	if err != nil {
		return err
	}
	return s.keep(ctx, starsWaitSetting, v)
}

// Holidays are when school is closed, as they were given, or nil.
func (s *Store) Holidays(ctx context.Context) ([]byte, error) { return s.kept(ctx, holidaysSetting) }

// SetHolidays keeps them.
func (s *Store) SetHolidays(ctx context.Context, holidays []byte) error {
	return s.keep(ctx, holidaysSetting, holidays)
}

// SchoolDays are how the school counts, as given, or nil.
func (s *Store) SchoolDays(ctx context.Context) ([]byte, error) { return s.kept(ctx, schoolSetting) }

// SetSchoolDays keeps it; nil forgets it.
func (s *Store) SetSchoolDays(ctx context.Context, days []byte) error {
	return s.keep(ctx, schoolSetting, append([]byte{}, days...))
}

// Rewards are on when there is a first moment from which stars can be spent; turned off, it is kept with a minus, so that
// turning them on again finds everyone's stars.

// RewardsSince is that moment in milliseconds, or 0 when rewards are off.
func (s *Store) RewardsSince(ctx context.Context) (int64, error) {
	at, err := s.rewards(ctx)
	return max(0, at), err
}

func (s *Store) rewards(ctx context.Context) (int64, error) {
	v, err := s.kept(ctx, rewardsSetting)
	if err != nil || len(v) == 0 {
		return 0, err
	}
	return strconv.ParseInt(string(v), 10, 64)
}

// SetRewards turns them on, from now when it is the first time, or off.
func (s *Store) SetRewards(ctx context.Context, on bool, now time.Time) error {
	at, err := s.rewards(ctx)
	if err != nil {
		return err
	}
	if at == 0 {
		at = now.UnixMilli()
	}
	if at = max(at, -at); !on {
		at = -at
	}
	return s.keep(ctx, rewardsSetting, []byte(strconv.FormatInt(at, 10)))
}
