import test from "node:test";
import assert from "node:assert/strict";
import { extractAuthorAvatar } from "../core/avatar-extractor.js";

test("OneReply Author Avatar Extraction — Unit & Regression Test Suite", async (t) => {
  await t.test("1. Direct TestID Extraction", () => {
    const mockArticle = {
      querySelector(sel) {
        if (sel === '[data-testid="Tweet-User-Avatar"] img') {
          return {
            src: "https://pbs.twimg.com/profile_images/12345/alice_bigger.jpg",
          };
        }
        return null;
      },
    };

    const avatar = extractAuthorAvatar(mockArticle, "alice");
    assert.equal(avatar, "https://pbs.twimg.com/profile_images/12345/alice_bigger.jpg");
  });

  await t.test("2. Author Handle Link Extraction", () => {
    const mockArticle = {
      querySelector(sel) {
        if (sel.includes('a[href*="/bob"]')) {
          return {
            src: "https://pbs.twimg.com/profile_images/67890/bob_200x200.jpg",
          };
        }
        return null;
      },
    };

    const avatar = extractAuthorAvatar(mockArticle, "bob");
    assert.equal(avatar, "https://pbs.twimg.com/profile_images/67890/bob_200x200.jpg");
  });

  await t.test("3. Quoted Tweet Disambiguation", () => {
    const quoteAvatar = {
      src: "https://pbs.twimg.com/profile_images/999/quoted_user.jpg",
    };
    const mainAvatar = {
      src: "https://pbs.twimg.com/profile_images/111/main_author.jpg",
    };

    const mockQuoteContainer = {
      contains(node) {
        return node === quoteAvatar;
      },
    };

    const mockArticle = {
      querySelector(sel) {
        if (sel.includes("quoteTweet")) return mockQuoteContainer;
        return null;
      },
      querySelectorAll(sel) {
        if (sel.includes("profile_images")) {
          // Quote tweet avatar appears first, author avatar second
          return [quoteAvatar, mainAvatar];
        }
        return [];
      },
    };

    const avatar = extractAuthorAvatar(mockArticle, "main_author");
    assert.equal(avatar, "https://pbs.twimg.com/profile_images/111/main_author.jpg");
  });

  await t.test("4. Logged-in User Filtering (Disambiguate reply composer avatar)", () => {
    const loggedInImg = {
      src: "https://pbs.twimg.com/profile_images/555/me.jpg",
      closest(sel) {
        return sel === "a" ? { getAttribute: () => "/my_handle" } : null;
      },
    };
    const authorImg = {
      src: "https://pbs.twimg.com/profile_images/777/author.jpg",
      closest(sel) {
        return sel === "a" ? { getAttribute: () => "/actual_author" } : null;
      },
    };

    const mockArticle = {
      querySelector() {
        return null;
      },
      querySelectorAll(sel) {
        if (sel.includes("profile_images")) {
          return [loggedInImg, authorImg];
        }
        return [];
      },
    };

    const avatar = extractAuthorAvatar(mockArticle, "actual_author", "my_handle");
    assert.equal(avatar, "https://pbs.twimg.com/profile_images/777/author.jpg");
  });

  await t.test("5. Fallback when avatar is missing", () => {
    const mockArticle = {
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      },
    };

    const avatar = extractAuthorAvatar(mockArticle, "charlie");
    assert.equal(avatar, null);
  });
});
