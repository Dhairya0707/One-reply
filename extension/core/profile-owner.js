// Only use account controls or the owner's profile header, never timeline handles.
export function profileOwner(doc, location, reserved) {
  const valid = value => /^[a-z0-9_]{1,15}$/i.test(value) && !reserved.has(value.toLowerCase());
  const link = doc.querySelector(
    'a[data-testid="AppTabBar_Profile_Link"], [data-testid="AppTabBar_Profile_Link"] a, nav a[aria-label="Profile" i]',
  );
  const href = link?.getAttribute("href");
  if (href) {
    try {
      const url = new URL(href, location.href);
      const handle = url.pathname.match(/^\/([a-z0-9_]+)\/?$/i)?.[1];
      if (/^(x|twitter)\.com$/i.test(url.hostname) && handle && valid(handle)) return handle;
    } catch { /* Try the account switcher while navigation loads. */ }
  }

  const control = doc.querySelector(
    '[data-testid="SideNav_AccountSwitcher_Button"], [data-testid="SideNav_AccountSwitcher"]',
  );
  const readHandle = node => {
    const text = [node?.innerText, node?.getAttribute("aria-label"), node?.textContent].filter(Boolean).join(" ");
    return text.match(/@([a-z0-9_]{1,15})\b/i)?.[1];
  };
  const account = readHandle(control);
  if (account && valid(account)) return account;

  const route = location.pathname.match(/^\/([a-z0-9_]{1,15})(?:\/with_replies)?\/?$/i);
  if (!route || !valid(route[1])) return null;
  const column = doc.querySelector('[data-testid="primaryColumn"]') || doc.querySelector("main");
  const edit = column?.querySelector('[data-testid="editProfileButton"], a[href="/settings/profile"]');
  if (!edit || edit.closest("article")) return null;
  const header = column.querySelector('[data-testid="UserName"]');
  if (!header || header.closest("article")) return null;
  // The URL can change before X replaces the previous profile's header.
  return readHandle(header)?.toLowerCase() === route[1].toLowerCase() ? route[1] : null;
}
