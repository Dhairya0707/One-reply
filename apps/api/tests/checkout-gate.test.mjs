import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isCheckoutAvailable } from "../src/routes/billing.ts";

const configured = {
  DODO_BILLING_ENABLED: "true",
  DODO_CHECKOUT_APPROVED: "true",
  DODO_PAYMENTS_API_KEY: "test-key",
  DODO_CREATOR_PRODUCT_ID: "test-product",
  DODO_BUSINESS_ID: "test-business",
  DODO_BRAND_ID: "test-brand",
};

describe("production checkout release gate", () => {
  it("keeps checkout unavailable until explicit approval and provider config exist", () => {
    assert.equal(isCheckoutAvailable({ ...configured, DODO_CHECKOUT_APPROVED: "false" }), false);
    assert.equal(isCheckoutAvailable({ ...configured, DODO_PAYMENTS_API_KEY: undefined }), false);
    assert.equal(isCheckoutAvailable({ ...configured, DODO_BILLING_ENABLED: "false" }), false);
    assert.equal(isCheckoutAvailable(configured), true);
  });
});
