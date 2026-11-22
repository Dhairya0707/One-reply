import test from "node:test";
import assert from "node:assert/strict";
import {
  determineInsertionAction,
  checkAndMarkOpId,
  findActiveComposer,
  verifyComposerContent,
} from "../core/composer-insertion.js";

test("OneReply Composer Insertion — Unit & Regression Test Suite", async (t) => {
  await t.test("1. Idempotency & Operation ID Deduplication", async (t2) => {
    await t2.test("should process new opId normally", () => {
      const opId = `test_op_${Date.now()}_1`;
      const check = checkAndMarkOpId(opId);
      assert.equal(check.isDuplicate, false);
    });

    await t2.test("should flag repeated opId as duplicate (rapid double-click protection)", () => {
      const opId = `test_op_${Date.now()}_2`;
      const first = checkAndMarkOpId(opId);
      const second = checkAndMarkOpId(opId);
      assert.equal(first.isDuplicate, false);
      assert.equal(second.isDuplicate, true);
    });

    await t2.test("should handle missing opId safely without throwing", () => {
      const check = checkAndMarkOpId(null);
      assert.equal(check.isDuplicate, false);
    });
  });

  await t.test("2. Insertion Policy & State Machine (determineInsertionAction)", async (t2) => {
    await t2.test("Scenario: Empty composer -> should insert_empty cleanly once", () => {
      const result = determineInsertionAction("", "Great insight on system design!");
      assert.equal(result.action, "insert_empty");
      assert.equal(result.reason, "composer_empty");
    });

    await t2.test("Scenario: Whitespace-only composer -> should insert_empty cleanly once", () => {
      const result = determineInsertionAction("   \n\t  ", "Great insight on system design!");
      assert.equal(result.action, "insert_empty");
    });

    await t2.test("Scenario: Exact same reply already present -> should skip to prevent duplicate", () => {
      const reply = "100% agree with your point about distributed caching.";
      const result = determineInsertionAction(reply, reply);
      assert.equal(result.action, "skip");
      assert.equal(result.reason, "already_present");
    });

    await t2.test("Scenario: Composer already contains reply as substring -> should skip", () => {
      const reply = "Distributed caching is the real bottleneck.";
      const current = `Hey @dev! ${reply} Thanks for sharing.`;
      const result = determineInsertionAction(current, reply);
      assert.equal(result.action, "skip");
      assert.equal(result.reason, "already_present");
    });

    await t2.test("Scenario: Regenerate & Insert -> should replace previous OneReply draft", () => {
      const oldDraft = "First draft that user wants to refine.";
      const newDraft = "Punchier second draft after clicking Refine.";
      const result = determineInsertionAction(oldDraft, newDraft, oldDraft);
      assert.equal(result.action, "replace_previous");
      assert.equal(result.reason, "replacing_previous_onereply_draft");
    });

    await t2.test("Scenario: Custom user text present -> should preserve existing user content and insert at cursor", () => {
      const userGreeting = "Hey @founder, big fan of the launch! ";
      const generatedReply = "The friction in onboarding is usually caused by too many permissions.";
      const lastDraft = "Some unrelated old draft";
      const result = determineInsertionAction(userGreeting, generatedReply, lastDraft);
      assert.equal(result.action, "insert_at_cursor");
      assert.equal(result.reason, "preserving_existing_user_content");
    });
  });

  await t.test("3. Composer Detection & Priority Hierarchy (findActiveComposer)", async (t2) => {
    // Mock DOM root for testing
    const createMockDocument = (html) => {
      const elements = [];
      return {
        querySelector(selector) {
          if (selector === '[role="dialog"]') {
            return html.includes('role="dialog"')
              ? {
                  querySelector(innerSelector) {
                    return html.includes('dialog_composer')
                      ? { isConnected: true, id: "modal-composer", getAttribute: () => "tweetTextarea_0" }
                      : null;
                  },
                }
              : null;
          }
          if (selector === '[data-testid="primaryColumn"]') {
            return html.includes('data-testid="primaryColumn"')
              ? {
                  querySelector(innerSelector) {
                    return html.includes('primary_composer')
                      ? { isConnected: true, id: "primary-composer" }
                      : null;
                  },
                }
              : null;
          }
          if (selector.includes('data-testid="tweetTextarea_0"')) {
            return html.includes('any_composer')
              ? { isConnected: true, id: "document-composer" }
              : null;
          }
          return null;
        },
      };
    };

    await t2.test("should prioritize modal composer over background timeline composer", () => {
      const mockDoc = createMockDocument(`
        <div data-testid="primaryColumn"><div class="primary_composer"></div></div>
        <div role="dialog"><div class="dialog_composer"></div></div>
      `);
      const target = findActiveComposer(mockDoc);
      assert.equal(target.type, "modal");
      assert.equal(target.element.id, "modal-composer");
    });

    await t2.test("should fall back to primary column composer when no modal is open", () => {
      const mockDoc = createMockDocument(`
        <div data-testid="primaryColumn"><div class="primary_composer"></div></div>
      `);
      const target = findActiveComposer(mockDoc);
      assert.equal(target.type, "inline");
      assert.equal(target.element.id, "primary-composer");
    });

    await t2.test("should return none when no composer exists on page", () => {
      const mockDoc = createMockDocument(`<div>Timeline with no composer</div>`);
      const target = findActiveComposer(mockDoc);
      assert.equal(target.type, "none");
      assert.equal(target.element, null);
    });
  });

  await t.test("4. Asynchronous React Reconcile Verification (verifyComposerContent)", async (t2) => {
    await t2.test("should verify successfully when text matches in DOM", async () => {
      const mockComposer = {
        textContent: "The friction in onboarding is usually caused by too many permissions.",
      };
      const verified = await verifyComposerContent(mockComposer, "The friction in onboarding", 50);
      assert.equal(verified, true);
    });

    await t2.test("should return false when target text is missing", async () => {
      const mockComposer = {
        textContent: "Completely unrelated content",
      };
      const verified = await verifyComposerContent(mockComposer, "Target reply", 50);
      assert.equal(verified, false);
    });
  });
});
