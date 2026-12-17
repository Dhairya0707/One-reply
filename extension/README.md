# OneReply Chrome extension

## Chrome Web Store

Run `npm ci`, `npm test` and `npm run package` in this directory. The ZIP in `release/` uses the production origins regardless of local development settings. It bundles all three scripts, uses system font fallbacks and excludes source files, environment files and tests. Increase the manifest version before each subsequent upload. See [store notes](STORE.md) for reviewer instructions.

## Build and connect

Install dependencies with `npm install`. Set `API_BASE_URL` and `WEB_APP_URL` in `extension/.env` to the same API and web origins used by the dashboard (`NEXT_PUBLIC_API_BASE_URL` in `apps/web/.env.local`). For the current local dashboard, the API is `https://onereply-api-test.dhairyadarji7867.workers.dev` and the web URL is `http://localhost:3000`. Run `npm run build`, then reload the unpacked extension in `chrome://extensions` and refresh the dashboard tab. The build updates the manifest host permissions, so Chrome may require you to re-enable the extension.

Sign in on the dashboard and select **Sync extension**. Pairing verifies the token against the extension API before reporting success. If the two API URLs differ, rebuild with matching URLs. A backend outage is reported instead of guessing the account plan or quota. Test and production Workers use separate databases and account entitlements.

The extension calls the backend for AI generation; do not embed provider API keys in its build.
