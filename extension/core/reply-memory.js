export function mountReplyMemory(root) {
  const find = selector => root.querySelector(selector);
  const status = find("#memory-state");
  const summaryState = find("#memory-summary-state");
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

  function setToggle(button, on) {
    button.setAttribute("aria-pressed", String(on));
    button.querySelector(".memory-toggle-text").textContent = on ? "On" : "Off";
  }

  function render(data) {
    controls.hidden = false;
    setToggle(enabled, Boolean(data.enabled));
    setToggle(learnNotes, data.learnFromNotes === true);
    summaryState.textContent = data.enabled ? "On" : "Off";
    summaryState.dataset.state = data.enabled ? "on" : "off";
    find("#memory-count").textContent = `${data.preferences.length} of ${data.limit}`;
    add.hidden = data.preferences.length >= data.limit;
    clear.hidden = data.preferences.length === 0;
    list.replaceChildren();

    if (data.preferences.length === 0) {
      const empty = document.createElement("div");
      empty.className = "memory-empty";
      empty.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a5 5 0 0 1 5 5c0 2-1 2.7-1 4H8c0-1.3-1-2-1-4a5 5 0 0 1 5-5Z"/><path d="M9 16h6M10 19h4"/></svg><p><strong>No rules yet</strong><span>Rate a reply or add a rule below. OneReply will use it in your next drafts.</span></p>';
      list.append(empty);
    }

    for (const entry of data.preferences) {
      const row = document.createElement("form");
      row.className = "memory-item";
      const head = document.createElement("div");
      head.className = "memory-item-head";
      const source = document.createElement("span");
      source.className = "memory-source";
      source.dataset.source = entry.source;
      source.textContent = entry.source === "learned" ? "Learned from feedback" : "Added by you";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>';
      remove.className = "memory-remove interactive-btn";
      remove.title = "Remove preference";
      remove.setAttribute("aria-label", `Remove preference: ${entry.preference}`);
      head.append(source, remove);
      const field = document.createElement("div");
      field.className = "memory-item-field";
      const text = document.createElement("input");
      text.className = "memory-input";
      text.value = entry.preference;
      text.maxLength = 160;
      text.required = true;
      text.setAttribute("aria-label", "Saved preference");
      const save = document.createElement("button");
      save.textContent = "Save";
      save.className = "memory-action btn-ghost interactive-btn";
      field.append(text, save);
      row.append(head, field);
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
