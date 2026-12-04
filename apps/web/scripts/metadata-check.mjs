import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("src/app");
const ignored = new Set(["layout.tsx", "not-found.tsx", "error.tsx", "global-error.tsx", "loading.tsx"]);
const issues = [];

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(fullPath);
    else if (entry.name === "page.tsx" || entry.name === "page.jsx") {
      const source = await readFile(fullPath, "utf8");
      let metadataFound = source.includes("export const metadata") || source.includes("export async function generateMetadata");
      let parent = path.dirname(fullPath);
      while (!metadataFound && parent.startsWith(root)) {
        for (const layout of ["layout.tsx", "layout.jsx"]) {
          try {
            const layoutSource = await readFile(path.join(parent, layout), "utf8");
            if (layoutSource.includes("export const metadata") || layoutSource.includes("generateMetadata")) metadataFound = true;
          } catch { /* Route segment has no layout. */ }
        }
        if (parent === root) break;
        parent = path.dirname(parent);
      }
      if (!metadataFound) {
        issues.push(`${path.relative(process.cwd(), fullPath)}: no metadata export found`);
      }
      const noindexDraft = source.includes("draftPolicyMetadata") || source.includes("index: false");
      if (/TODO|draft stub|awaiting approval/i.test(source) && source.includes("siteMetadata") && !noindexDraft) {
        issues.push(`${path.relative(process.cwd(), fullPath)}: review placeholder or draft content before indexing`);
      }
    }
  }
}

await walk(root);
if (issues.length) {
  console.error(issues.map((issue) => `- ${issue}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log("Metadata check passed for app pages.");
}
