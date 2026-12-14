import assert from "node:assert/strict";
import { test } from "node:test";
import { activeChild, activeLabel, isActive, type NavLink } from "../lib/admin/nav";

const help: NavLink = { href: "/admin/help/assigned", label: "Charity help", children: [{ href: "/admin/help/assigned", label: "Case assigned" }, { href: "/admin/help", label: "Charity help maintain" }] };
const users: NavLink = { href: "/admin/donations", label: "Charity entry & cash book", children: [{ href: "/admin/donations", label: "Charity entry" }, { href: "/admin/cashbook", label: "Cash book" }] };

test("the longest matching sub-link is the active one", () => {
  assert.equal(activeChild("/admin/help/assigned", help)?.label, "Case assigned");
  assert.equal(activeChild("/admin/help", help)?.label, "Charity help maintain");
  assert.equal(activeChild("/admin/help/abc-123", help)?.label, "Charity help maintain");
  assert.equal(activeChild("/admin/cashbook", users)?.label, "Cash book");
  assert.equal(activeChild("/admin/donations/thank/x", users)?.label, "Charity entry");
});

test("a group is active only inside its pages, and the phone bar names the page", () => {
  assert.equal(isActive("/admin/members", users), false);
  assert.equal(isActive("/admin/donations", users), true);
  const links: NavLink[] = [{ href: "/admin", label: "Dashboard" }, users, help];
  assert.equal(activeLabel("/admin/help/assigned", links), "Case assigned");
  assert.equal(activeLabel("/admin", links), "Dashboard");
  assert.equal(activeLabel("/admin/nowhere", links), undefined);
});
