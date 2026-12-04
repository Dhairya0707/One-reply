# Business and policy worksheet

Status: unapproved draft. The owner has not supplied business details. Do not publish invented identity or contact details. The implementation can be prepared before these answers; public release cannot be represented as approved.

| Decision | Proposed drafting default | Required evidence |
| --- | --- | --- |
| Operator/entity and country/address | Unset | Actual operator details and required public address |
| Support/business/security contact | Email links; no form backend | Working, monitored mailboxes and successful delivery check |
| Public plans | Free and Creator; internal `pro` remains compatible | Owner acceptance of price, quotas and supported countries |
| Renewal | Monthly Creator; checkout shows final total and applicable tax | Live catalog verification and approved disclosure |
| Cancellation | Stop renewal through provider portal; ordinary cancellation keeps access through the paid period | Sandbox and live provider checks |
| Account deletion | Immediate access revocation; subscription cancellation and provider cleanup retry automatically | Implementation acceptance; explain pending cleanup clearly |
| Refunds | Review billing errors and duplicate charges; statutory rights preserved | Owner-approved window/eligibility and legal review; no guarantee invented |
| Minimum age | Unset | Owner decision and legal review; do not publish an age until confirmed |
| Data retention | Unset by category; product deletion currently preserves billing/webhook audit rows | Approve category-specific durations and implement scheduled purge jobs |
| Analytics/tracing | Optional Umami; Langfuse code emits operational metadata without prompts, generated text, or account IDs | Verify whether enabled, then record provider terms, access, region, and retention |
| Human access | Restricted operational support access | Actual staff access controls and support consent decision |
| Governing law and liability | Unset | Legal advice appropriate to operator and customers |
| Material policy changes | Publish version/date and provide required notices | Approved notification process |
| Support promises | No priority/SLA promise at launch | Reintroduce only with actual support capacity |

Provider retention, training use, subprocessors, international transfers, deletion and account settings need documented verification for each enabled provider. See the read-only [provider settings audit](provider-settings-audit.md) for the current Cloudflare/Clerk findings and missing evidence. Technical code inspection cannot prove these facts.
