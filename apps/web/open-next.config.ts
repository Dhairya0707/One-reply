import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Serve prerendered MDX and sitemap data without reading the build filesystem at runtime.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
