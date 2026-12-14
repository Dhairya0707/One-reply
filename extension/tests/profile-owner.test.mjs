import { test } from "node:test";
import assert from "node:assert/strict";
import { profileOwner } from "../core/profile-owner.js";

function detect(path, { href, edit = true, header = "Dhairya\n@sample_user", account, article = false } = {}) {
  const column = {
    querySelector(selector) {
      if (selector.includes("editProfileButton")) return edit ? { closest: () => null } : null;
      if (selector.includes("UserName")) return { innerText: header, closest: () => article, getAttribute: () => null };
    },
  };
  const doc = {
    querySelector(selector) {
      if (selector.includes("AppTabBar_Profile_Link") && href) return { getAttribute: () => href };
      if (selector.includes("AccountSwitcher") && account) return { getAttribute: () => account };
      if (selector.includes("primaryColumn")) return column;
    },
  };
  return profileOwner(doc, new URL(path, "https://x.com"), new Set(["home", "i"]));
}

test("compact sidebar with owner edit control supports posts and replies", () => {
  assert.equal(detect("/sample_user"), "sample_user");
  assert.equal(detect("/Sample_User/with_replies"), "Sample_User");
});
test("ignores other profiles, stale headers, timeline handles and status pages", () => {
  assert.equal(detect("/sample_user", { edit: false }), null);
  assert.equal(detect("/another_user"), null);
  assert.equal(detect("/sample_user", { article: true }), null);
  assert.equal(detect("/sample_user/status/123"), null);
  assert.equal(detect("/home", { header: "@home" }), null);
});
test("uses live account controls over a different profile", () => {
  assert.equal(detect("/sample_user", { href: "https://x.com/owner" }), "owner");
  assert.equal(detect("/sample_user", { href: "/i/user/123", account: "Account @owner" }), "owner");
  assert.equal(detect("/home", { href: "/owner/" }), "owner");
});
