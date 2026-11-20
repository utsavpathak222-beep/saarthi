---
name: deadline-planner
description: Use when building deadline lists, countdowns, "can I still apply" status or Google Calendar links for a student's exam from the ingested rules.
---
# Deadline planner
- Source of dates: rules JSON key_dates (start, end, time, kind, page, quote). Never hardcode dates.
- Compare with now in Asia/Kolkata including the time (e.g. 23:50). Status: closed / open now (ends in X h or days) / upcoming (opens in N days). If the main window closed, show the next open one (late fee, correction).
- Calendar link: https://calendar.google.com/calendar/render?action=TEMPLATE&text=<title>&dates=<start>/<end>&details=<desc with source + page>&ctz=Asia/Kolkata. All-day events: YYYYMMDD/YYYYMMDD+1. URL-encode every value. Open one link in the browser to test.
