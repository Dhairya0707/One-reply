export function mountReplyMemory(root) {
  const find = selector => root.querySelector(selector);
  const status = find("#memory-state");
  const controls = find("#memory-controls");
  const enabled = find("#memory-enabled");
  const learnNotes = find("#memory-learn-notes");
  const list = find("#memory-list");
  const add = find("#memory-add");
  const preference = find("#memory-preference");
  const clear = find("#memory-clear");
  const retry = find("#memory-retry");
  let busy = false;
  let session = 0;

  async function request(method, payload = {}) {
    const data = await chrome.runtime.sendMessage({ type: "REPLY_MEMORY", method, ...payload });
    if (!data || data.error) throw new Error(data?.error || "Reply Memory unavailable.");
    return data;
  }

  function render(data) {
    controls.hidden = false;
    enabled.setAttribute("aria-pressed", String(data.enabled));
    enabled.textContent = data.enabled ? "On" : "Off";
    learnNotes.setAttribute("aria-pressed", String(data.learnFromNotes === true));
    learnNotes.textContent = data.learnFromNotes ? "On" : "Off";
    find("#memory-count").textContent = `${data.preferences.length} of ${data.limit}`;
    add.hidden = data.preferences.length >= data.limit;
    clear.hidden = data.preferences.length === 0;
    list.replaceChildren();
    for (const entry of data.preferences) {
      const row = document.createElement("form");
      row.className = "memory-form";
      const text = document.createElement("input");
      text.className = "memory-input";
      text.value = entry.preference;
      text.maxLength = 160;
      text.required = true;
      text.setAttribute("aria-label", "Saved preference");
      const save = document.createElement("button");
      save.textContent = "Save";
      save.className = "memory-action btn-ghost interactive-btn";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>';
      remove.className = "memory-action memory-remove btn-ghost interactive-btn";
      remove.title = "Remove preference";
      remove.setAttribute("aria-label", `Remove preference: ${entry.preference}`);
      const source = document.createElement("span");
      source.className = "memory-source";
      source.textContent = entry.source === "learned" ? "Learned from feedback" : "Added by you";
      row.append(text, save, remove, source);
      row.addEventListener("submit", event => {
        event.preventDefault();
        update("PUT", { id: entry.id, preference: text.value });
      });
      remove.addEventListener("click", () => update("DELETE", { id: entry.id }));
      list.append(row);
    }
  }

  async function update(method = "GET", body, onSuccess) {
    if (busy) return;
    const current = session;
    busy = true;
    controls.inert = true;
    retry.hidden = true;
    status.removeAttribute("data-error");
    status.textContent = method === "GET" ? "Loading preferences…" : "Saving…";
    try {
      if (method !== "GET") await request(method, body);
      const data = await request("GET");
      if (current !== session) return;
      render(data);
      onSuccess?.();
      status.textContent = method === "GET" ? "" : "Saved";
    } catch (error) {
      if (current !== session) return;
      retry.hidden = method !== "GET";
      status.dataset.error = "";
      status.textContent = error.message;
    } finally {
      if (current === session) {
        controls.inert = false;
        busy = false;
      }
    }
  }

  root.addEventListener("toggle", () => { if (root.open) update(); });
  enabled.addEventListener("click", () => update("PUT", { enabled: enabled.getAttribute("aria-pressed") !== "true" }));
  learnNotes.addEventListener("click", () => update("PUT", { learnFromNotes: learnNotes.getAttribute("aria-pressed") !== "true" }));
  retry.addEventListener("click", () => update());
  add.addEventListener("submit", event => {
    event.preventDefault();
    update("POST", { preference: preference.value }, () => { preference.value = ""; });
  });
  clear.addEventListener("click", () => {
    if (window.confirm("Clear all saved reply preferences?")) update("DELETE");
  });
  return () => {
    session++;
    busy = false;
    controls.hidden = true;
    list.replaceChildren();
    preference.value = "";
    status.textContent = "";
    status.removeAttribute("data-error");
    retry.hidden = true;
    root.open = false;
  };
}
