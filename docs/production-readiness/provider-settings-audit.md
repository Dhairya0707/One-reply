# Provider settings audit — December 4, 2026

This is a read-only snapshot of connected account configuration and repository bindings. It does not establish provider-wide data processing terms. No secret values, account identifiers, or user records are included. Configuration changes and deployments were not made during this audit.

## Verified account state

| Service | Evidence checked | Finding | Release status |
| --- | --- | --- | --- |
| Cloudflare Workers | Read-only settings for the existing `onereply-api` and `onereply-api-test` scripts | Production logs are enabled and persisted; tracing is disabled. Query-string redaction is disabled in the deployed production script. The production script has no Dodo or rate-limit binding. Test script has a Dodo test queue. | Repo config now enables query redaction and adds an IP rate-limit binding, but neither change is deployed. Log retention is not exposed by the checked settings and remains unverified. |
| Cloudflare D1 | Read-only database metadata | `onereply-prod` and `onereply-test` exist; neither reports a jurisdiction restriction. | Time Travel/backup retention, location, access policy, and restore exercise remain unverified. |
| Clerk | Read-only OneReply application and development-instance configuration | OneReply has a development instance only. Sign-up is public; email-code verification is enabled; user lockout is enabled at 10 attempts for 60 minutes; PII protection and bulk enumeration protection are enabled. CAPTCHA and MFA are disabled; allowlist/blocklist enforcement is disabled; Clerk legal-consent URLs are unset. | No production instance exists in the connected OneReply application. Production origins, access controls, consent, retention, and deletion behavior remain launch gates. |

## Not verifiable from connected account tools

| Service | Repository evidence | Still needs direct provider-account or contract evidence |
| --- | --- | --- |
| Groq | Production Worker has a Groq API-key binding; API forwards user text and selected voice samples for inference. | Organization access controls, retention, data use/model-training setting, region, staff access, and DPA. |
| NVIDIA | Production Worker has an NVIDIA API-key binding; API may send the same content as fallback and uses a separate voice model. | Organization access controls, retention, data use/model-training setting, region, staff access, and DPA. |
| Dodo Payments | Production Worker currently has no Dodo bindings; test config has test-mode catalog and queue bindings. | Live account access controls, transaction/subscription retention, subprocessors, regions, tax/refund setup, and DPA. |
| Fontshare | Root layout requests Satoshi and Cabinet Grotesk from `api.fontshare.com`; Caveat and JetBrains Mono are bundled locally. | Account access controls, request-log retention, terms, and any content/data use beyond serving fonts remain unverified. |
| Umami | Optional tracker code exists and loads only when both public site ID and script URL are configured. Automatic page tracking excludes auth/admin paths and strips query strings; named product events are explicitly allowlisted. | Website deployment variables, analytics project access, event retention, data region, and active collection settings were not available to this audit. |
| Langfuse | Optional API instrumentation code exists; no Langfuse binding appeared on the checked production Worker. The current code sends operation/model/outcome/latency/token/request/trace metadata, without prompts, generated text, or account IDs. | Confirm no separate deployment is configured; if enabled, verify project access, retention, region, and DPA. |

Public provider documentation is useful context, but it does not prove the connected account's active settings. Groq's current [data controls documentation](https://console.groq.com/docs/your-data) says inference inputs/outputs are not retained by default, describes up-to-30-day reliability/abuse retention, and provides an organization-level zero-data-retention control; the corresponding OneReply setting was not accessible. The [Groq services agreement](https://console.groq.com/docs/legal/services-agreement) says inputs/outputs are not used for model training unless the customer explicitly grants permission or instructs it. Clerk's [log documentation](https://clerk.com/docs/guides/dashboard/logs/overview) says log retention depends on the subscribed plan; the OneReply Clerk plan was not exposed in the checked configuration. Cloudflare's [Logpush retention documentation](https://developers.cloudflare.com/logs/logpull/enabling-log-retention/) covers HTTP request logs and should not be treated as proof of Workers observability-log retention. Dodo's [privacy notice](https://dodopayments.com/privacy-policy.html) describes retention based on legal and industry requirements but does not establish the OneReply account's transaction-retention configuration. NVIDIA account/model-specific data-use settings and Fontshare account/log settings were not verified.

## Required evidence to close

- Save dated screenshots or exports of each enabled provider's organization access controls, retention settings, model-training/data-use settings, region, and subprocessor/DPA terms.
- Record the exact deployed settings after changes. Source configuration is not proof of active settings.
- For AI providers, verify whether prompts, post context, draft text, and voice samples can be retained or used for training. Do not state that providers do not train on submitted content unless the active account setting or contract proves it.
- For Cloudflare logs, set query-string redaction in the next Worker deployment, confirm the observed deployed setting, and document log retention and who can access logs.
- For Clerk, create and configure the production instance after domain ownership is established; review sign-up access, bot protection, lockout, MFA policy, consent URLs, and deletion/retention behavior.
- For D1, choose backup/Time Travel retention and region, document restore steps, then perform and record a restore exercise.
