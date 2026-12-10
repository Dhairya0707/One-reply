const reasons = [
  ["too_ai", "Sounds AI-generated"], ["generic", "Too generic"],
  ["too_long", "Too long"], ["too_short", "Too short"],
  ["too_formal", "Too formal"], ["too_casual", "Too casual"],
  ["missed_context", "Missed the context"], ["not_my_style", "Not my writing style"],
  ["repetitive", "Too repetitive"], ["too_many_emojis", "Too many emojis"],
  ["ignored_instructions", "Missed my instructions"], ["other", "Other"],
];

export function mountReplyFeedback(container, send) {
  const doc = container.ownerDocument;
  container.classList.add("reply-feedback");

  const bar = doc.createElement("div");
  bar.className = "reply-feedback-bar";
  const title = doc.createElement("span");
  title.className = "reply-feedback-title";
  title.textContent = "Rate this reply";
  const group = doc.createElement("div");
  group.className = "reply-feedback-actions";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Rate this reply");

  const styles = doc.createElement("style");
  styles.textContent = feedbackStyles;
  const buttons = ["up", "down"].map((rating, index) => {
    const button = doc.createElement("button");
    button.type = "button";
    button.dataset.rating = rating;
    button.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g${index ? ' transform="rotate(180 12 12)"' : ""}><path d="M7 10v10H3V10zM7 10l5-7c2 0 3 1.5 2.5 3.5L14 10h5a2 2 0 0 1 2 2.4l-1.3 6a2 2 0 0 1-2 1.6H7"/></g></svg><span>${index ? "Needs work" : "Helpful"}</span>`;
    button.title = index ? "Needs work" : "Helpful";
    button.setAttribute("aria-label", index ? "Rate reply negatively" : "Rate reply positively");
    button.addEventListener("click", () => {
      if (!state.ready) {
        load();
      } else if (state.vote?.rating === rating) {
        save("DELETE");
      } else {
        save("PUT", { rating });
      }
    });
    group.append(button);
    return button;
  });
  const status = doc.createElement("span");
  status.className = "reply-feedback-status";
  status.setAttribute("role", "status");
  bar.append(title, group, status);

  const details = doc.createElement("form");
  details.className = "reply-feedback-details";
  const close = doc.createElement("button");
  close.type = "button";
  close.className = "reply-feedback-close";
  close.title = "Close feedback details";
  close.setAttribute("aria-label", "Close feedback details");
  close.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  const reasonGroup = doc.createElement("fieldset");
  const legend = doc.createElement("legend");
  legend.textContent = "What did not feel right?";
  reasonGroup.append(legend);
  const options = reasons.map(([value, label]) => {
    const item = doc.createElement("label");
    const input = doc.createElement("input");
    input.type = "checkbox";
    input.value = value;
    const text = doc.createElement("span");
    text.textContent = label;
    item.append(input, text);
    reasonGroup.append(item);
    return input;
  });
  const comment = doc.createElement("textarea");
  comment.setAttribute("aria-label", "Optional feedback comment");
  comment.placeholder = "Add a note (optional)";
  comment.maxLength = 500;
  comment.rows = 2;
  const detailFoot = doc.createElement("div");
  detailFoot.className = "reply-feedback-detail-foot";
  const submit = doc.createElement("button");
  submit.type = "submit";
  submit.className = "reply-feedback-submit";
  submit.textContent = "Save feedback";
  const hint = doc.createElement("span");
  hint.className = "reply-feedback-hint";
  hint.textContent = "Your note helps OneReply learn your style.";
  detailFoot.append(submit, hint);
  details.append(close, reasonGroup, comment, detailFoot);
  container.append(bar, details, styles);

  let state = {};
  const writes = new Map();
  function render() {
    container.hidden = !state.id;
    buttons.forEach((button, index) => {
      button.disabled = !!state.pending;
      button.setAttribute("aria-pressed", String(state.vote?.rating === (index ? "down" : "up")));
    });
    details.hidden = !state.ready || !state.vote || !!state.detailsClosed;
    reasonGroup.hidden = state.vote?.rating !== "down";
    submit.disabled = !!state.pending;
    reasonGroup.disabled = comment.disabled = !!state.pending;
  }

  function request(method, current, body) {
    return new Promise((resolve, reject) => {
      send({ type: "REPLY_FEEDBACK", outputId: current.id, method, body }, (result, error) => {
        if (error || result?.error || !result) reject(new Error("Feedback request failed"));
        else resolve(result.feedback);
      });
    });
  }

  async function load() {
    const current = state;
    current.pending = true;
    status.textContent = "Loading rating…";
    render();
    try {
      await writes.get(current.id)?.catch(() => {});
      current.vote = await request("GET", current);
      current.ready = true;
      if (state === current) {
        fillDetails();
        status.textContent = "";
      }
    } catch {
      if (state === current) status.textContent = "Could not load rating. Select a thumb to retry.";
    } finally {
      current.pending = false;
      if (state === current) render();
    }
  }

  function fillDetails() {
    options.forEach(input => { input.checked = state.vote?.reasons?.includes(input.value) ?? false; });
    comment.value = state.vote?.comment ?? "";
  }

  async function save(method, body) {
    const current = state;
    current.pending = true;
    status.textContent = "Saving…";
    render();
    try {
      const write = request(method, current, body);
      writes.set(current.id, write);
      current.vote = await write;
      if (state === current) {
        fillDetails();
        state.detailsClosed = false;
        status.textContent = method === "DELETE" ? "Rating removed" : "Thanks. Feedback saved.";
      }
    } catch {
      if (state === current) status.textContent = "Could not save feedback. Try again.";
    } finally {
      writes.delete(current.id);
      current.pending = false;
      if (state === current) render();
    }
  }

  close.addEventListener("click", () => {
    state.detailsClosed = true;
    render();
  });

  details.addEventListener("submit", event => {
    event.preventDefault();
    if (state.pending || !state.vote) return;
    save("PUT", { rating: state.vote.rating, reasons: options.filter(input => input.checked).map(input => input.value), comment: comment.value });
  });

  render();
  return (id) => {
    if (id === state.id) return;
    state = { id };
    status.textContent = "";
    fillDetails();
    render();
    if (id) load();
  };
}

const feedbackStyles = `
.reply-feedback { flex-basis:100%; min-width:0; font:inherit; font-size:12px; }
.reply-feedback[hidden], .reply-feedback [hidden] { display:none!important }
.reply-feedback-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px; min-height:32px }
.reply-feedback-title { flex:1 1 auto; min-width:0; color:var(--muted-strong); font-size:11px; font-weight:600; letter-spacing:.01em }
.reply-feedback-actions { display:inline-flex; flex:none; overflow:hidden; border:1px solid var(--border); border-radius:9px; background:var(--tile-bg,var(--soft-bg,transparent)) }
.reply-feedback-actions button { display:inline-flex; align-items:center; gap:5px; height:28px; padding:0 9px; border:0; border-inline-start:1px solid var(--border); background:transparent; color:var(--muted-strong); font:inherit; font-size:11.5px; font-weight:600; line-height:1; cursor:pointer; transition:background-color .15s ease, color .15s ease }
.reply-feedback-actions button:first-child { border-inline-start:0 }
.reply-feedback-actions button:hover { background:color-mix(in srgb,var(--fg) 6%,transparent); color:var(--fg) }
.reply-feedback-actions button[data-rating="up"][aria-pressed="true"] { background:color-mix(in srgb,var(--good) 14%,transparent); color:var(--good) }
.reply-feedback-actions button[data-rating="down"][aria-pressed="true"] { background:color-mix(in srgb,var(--danger-fg) 14%,transparent); color:var(--danger-fg) }
.reply-feedback-actions button:focus-visible { outline:2px solid var(--accent); outline-offset:-2px }
.reply-feedback-status { flex-basis:100%; color:var(--muted-strong); font-size:11px; line-height:1.4 }
.reply-feedback-status:empty { display:none }
.reply-feedback-details { position:relative; margin-top:8px; padding:11px; border:1px solid var(--border); border-radius:12px; background:var(--soft-bg,transparent) }
.reply-feedback-close { position:absolute; top:7px; inset-inline-end:7px; display:grid; place-items:center; width:22px; height:22px; padding:0; border:1px solid transparent; border-radius:7px; background:transparent; color:var(--muted-strong); cursor:pointer }
.reply-feedback-close:hover { border-color:var(--border); background:var(--tile-bg,var(--soft-bg,transparent)); color:var(--fg) }
.reply-feedback-close:focus-visible { outline:2px solid var(--accent); outline-offset:1px }
.reply-feedback-details fieldset { display:flex; flex-wrap:wrap; gap:5px; min-width:0; margin:0; padding:0; border:0 }
.reply-feedback-details legend { width:100%; margin-bottom:7px; padding-inline-end:26px; color:var(--fg); font-weight:600; font-size:11.5px }
.reply-feedback-details label { display:inline-flex; position:relative; align-items:center; min-height:26px; padding:2px 8px; border:1px solid var(--border); border-radius:99px; background:var(--tile-bg,transparent); color:var(--muted-strong); cursor:pointer; font-size:11px; line-height:1.3; transition:border-color .14s ease, color .14s ease, background-color .14s ease }
.reply-feedback-details label:hover { border-color:color-mix(in srgb,var(--accent) 45%,var(--border)); color:var(--fg) }
.reply-feedback-details label:has(input:checked) { border-color:color-mix(in srgb,var(--accent) 55%,transparent); background:color-mix(in srgb,var(--accent) 12%,transparent); color:var(--accent) }
.reply-feedback-details label input { position:absolute; opacity:0; width:1px; height:1px }
.reply-feedback-details label:focus-within { outline:2px solid var(--accent); outline-offset:2px }
.reply-feedback-details textarea { display:block; box-sizing:border-box; width:100%; margin:9px 0; padding:8px 10px; resize:vertical; border:1px solid var(--border); border-radius:9px; background:var(--inner-bg,transparent); color:inherit; font:inherit; font-size:12px; line-height:1.45 }
.reply-feedback-details textarea:focus-visible { outline:2px solid var(--accent); outline-offset:1px; border-color:var(--accent) }
.reply-feedback-detail-foot { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px }
.reply-feedback-submit { min-height:30px; padding:4px 12px; border:1px solid transparent; border-radius:8px; background:var(--cta-bg,var(--accent)); color:var(--cta-fg,#fff); font:inherit; font-size:11.5px; font-weight:600; cursor:pointer }
.reply-feedback-submit:hover { filter:brightness(1.05) }
.reply-feedback-hint { color:var(--muted-strong); font-size:10.5px }
.reply-feedback button:disabled { opacity:.55; cursor:wait }
`;
