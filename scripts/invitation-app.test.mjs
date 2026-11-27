import test from "node:test";
import assert from "node:assert/strict";
import { invitationAppLinks } from "../lib/invitation-app.mjs";

test("app handoff retains only the validated public invitation", () => {
  assert.deepEqual(invitationAppLinks("family_2026-a"), {
    web: "https://hatpull.com/join/family_2026-a",
    native: "hatpull://join/family_2026-a",
  });
  assert.ok(invitationAppLinks("a".repeat(64)));
});

test("invalid codes cannot add credentials, queries or alternate destinations", () => {
  for (const code of [null, undefined, 12, "", "a".repeat(65), "a?t=private", "a?a=organizer", "../g/private", "a#name", "a%3Ftoken", "https://example.com", "a,b", "a\nb"]) {
    assert.equal(invitationAppLinks(code), null);
  }
});
