import test from "node:test";
import assert from "node:assert/strict";
import { calendarReminders } from "../src/domain/reminders";
test("calendario local, diario y sin duplicados", () => {
  const item = { kind: "water" as const, time: "08:15" };
  const result = calendarReminders("2026-05-02", [item, item]);
  assert.equal(result.match(/BEGIN:VEVENT/g)?.length, 1);
  assert.match(result, /DTSTART:20260502T081500\r\n/);
  assert.match(result, /RRULE:FREQ=DAILY/);
  assert.match(result, /TRIGGER:PT0S/);
  assert.doesNotMatch(result, /[^\r]\n/);
  assert.throws(() => calendarReminders("2026-02-29", [item]));
  assert.throws(() =>
    calendarReminders("2026-01-01", [{ ...item, time: "29:95" }]),
  );
});
