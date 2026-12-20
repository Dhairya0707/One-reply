export const DEFAULT_CHROME_WEB_STORE_URL =
  "https://chromewebstore.google.com/detail/onereply/klanimijaaacdfjflcplimpjocldiaoo";

export function getChromeWebStoreUrl(): string {
  const configured = process.env.NEXT_PUBLIC_CHROME_WEB_STORE_URL;
  if (configured) {
    try {
      const url = new URL(configured);
      if (
        url.protocol === "https:" &&
        ["chromewebstore.google.com", "chrome.google.com"].includes(url.hostname)
      ) {
        return url.toString();
      }
    } catch {
      /* Fall back to the canonical Chrome Web Store listing. */
    }
  }
  return DEFAULT_CHROME_WEB_STORE_URL;
}

export const CHROME_WEB_STORE_URL = getChromeWebStoreUrl();
