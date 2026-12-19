import assert from "node:assert/strict";
import { test } from "node:test";
import { NAV_LINKS } from "../lib/sections.ts";

test("home-page anchors come before links to other pages", () => {
  const isAnchor = NAV_LINKS.map((link) => link.id !== undefined);
  assert.deepEqual(isAnchor, [...isAnchor].sort((a, b) => Number(b) - Number(a)));
});
