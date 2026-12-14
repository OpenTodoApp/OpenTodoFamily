package opentodo

import (
	"context"
	"net/http"
	"net/url"
)

// Calendar is one that OpenTodo reads at its address. URL is empty for everyone but the person who added it.
type Calendar struct {
	ID            string  `json:"id"`
	URL           string  `json:"url"`
	Name          string  `json:"name"`
	Enabled       bool    `json:"enabled"`
	WorkspaceID   *string `json:"workspaceId"`
	Mine          bool    `json:"mine"`
	LastSuccessAt *Millis `json:"lastSuccessAt"`
}

// When is one end of an event: a day, with a time unless it is a whole day, and a zone unless the time is the same anywhere.
type When struct{ Date, Time, TZ string }

// Event is something in a calendar. The End of a whole day is the day after. Its ID is another one once it begins at
// another time; the UID is the calendar's own and stays, but every time of a series has the same.
type Event struct {
	ID             string `json:"id"`
	SubscriptionID string `json:"subscriptionId"`
	UID            string `json:"uid"`
	Summary        string `json:"summary"`
	Location       string `json:"location"`
	Start          When   `json:"start"`
	End            When   `json:"end"`
	AllDay         bool   `json:"allDay"`
}

const calendarsPath = "/calendar-feeds/subscriptions"

// Events lists what is in the calendars from one day until another, and those calendars, without their addresses.
func (c *Caller) Events(ctx context.Context, from, to string) ([]Event, []Calendar, error) {
	var got struct {
		Events        []Event
		Subscriptions []Calendar
	}
	_, err := c.do(ctx, http.MethodGet, "/calendar-feeds/events", url.Values{"from": {from}, "to": {to}}, nil, &got)
	return got.Events, got.Subscriptions, err
}

// Calendars lists them with the addresses of one's own.
func (c *Caller) Calendars(ctx context.Context) ([]Calendar, error) {
	var got struct{ Subscriptions []Calendar }
	_, err := c.do(ctx, http.MethodGet, calendarsPath, nil, nil, &got)
	return got.Subscriptions, err
}

type oneCalendar struct{ Subscription Calendar }

// AddCalendar makes OpenTodo read a calendar for a workspace. It answers after the first try to read it.
func (c *Caller) AddCalendar(ctx context.Context, address, name, workspaceID string) (*Calendar, error) {
	got, err := send[oneCalendar](ctx, c, http.MethodPost, calendarsPath, map[string]string{"url": address, "name": name, "workspaceId": workspaceID})
	if err != nil {
		return nil, err
	}
	return &got.Subscription, nil
}

// RenameCalendar needs the person who added it.
func (c *Caller) RenameCalendar(ctx context.Context, id, name string) error {
	_, err := c.do(ctx, http.MethodPatch, calendarsPath+"/"+url.PathEscape(id), nil, map[string]string{"name": name}, nil)
	return err
}

// DeleteCalendar needs the person who added it.
func (c *Caller) DeleteCalendar(ctx context.Context, id string) error {
	_, err := c.do(ctx, http.MethodDelete, calendarsPath+"/"+url.PathEscape(id), nil, nil, nil)
	return err
}
