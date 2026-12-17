---
name: local-calendar
description: Create and review local calendar events without external OAuth.
---

# Local calendar

1. Prefer absolute ISO timestamps when calling `add_event`.
2. Before adding a conflicting-looking event, call `list_events` for that day.
3. Confirm the saved event id in the reply.
