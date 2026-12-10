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
  const styles = doc.createElement("style");
  styles.textContent = feedbackStyles;
  const buttons = ["up", "down"].map((rating, index) => {
    const button = doc.createElement("button");
    button.type = "button";
    button.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g${index ? ' transform="rotate(180 12 12)"' : ""}><path d="M7 10v10H3V10zM7 10l5-7c2 0 3 1.5 2.5 3.5L14 10h5a2 2 0 0 1 2 2.4l-1.3 6a2 2 0 0 1-2 1.6H7"/></g></svg>`;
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
    container.append(button);
    return button;
  });
  const status = doc.createElement("span");
  status.setAttribute("role", "status");
  const details = doc.createElement("form");
  const reasonGroup = doc.createElement("fieldset");
  const legend = doc.createElement("legend");
  legend.textContent = "What didn’t feel right?";
  reasonGroup.append(legend);
  const options = reasons.map(([value, label]) => {
    const item = doc.createElement("label");
    const input = doc.createElement("input");
    input.type = "checkbox";
    input.value = value;
    item.append(input, label);
    reasonGroup.append(item);
    return input;
  });
  const comment = doc.createElement("textarea");
  comment.setAttribute("aria-label", "Optional feedback comment");
  comment.placeholder = "Add a note (optional)";
  comment.maxLength = 500;
  comment.rows = 2;
  const submit = doc.createElement("button");
  submit.textContent = "Save details";
  details.append(reasonGroup, comment, submit);
  container.append(status, details, styles);

  let state = {};
  const writes = new Map();
  function render() {
    container.hidden = !state.id;
    buttons.forEach((button, index) => {
      button.disabled = !!state.pending;
      button.setAttribute("aria-pressed", String(state.vote?.rating === (index ? "down" : "up")));
    });
    details.hidden = !state.ready || !state.vote;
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
      if (state === current) status.textContent = "Couldn’t load rating. Select a thumb to retry.";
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
        status.textContent = method === "DELETE" ? "Rating removed" : "Feedback saved";
      }
    } catch {
      if (state === current) status.textContent = "Couldn’t save feedback. Try again.";
    } finally {
      writes.delete(current.id);
      current.pending = false;
      if (state === current) render();
    }
  }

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
.reply-feedback { flex-basis:100%; min-width:0; font:inherit; font-size:12px; padding-block:4px }
.reply-feedback[hidden], .reply-feedback [hidden] { display:none!important }
.reply-feedback > button { display:inline-grid; place-items:center; vertical-align:middle; width:32px; height:32px; min-height:32px; margin-right:4px; padding:0; border:1px solid var(--border); border-radius:9px; color:var(--muted); background:var(--soft-bg,transparent); cursor:pointer }
.reply-feedback > button:hover, .reply-feedback label:hover { border-color:color-mix(in srgb,var(--accent) 45%,var(--border)) }
.reply-feedback > button[aria-pressed="true"], .reply-feedback label:has(input:checked) { color:var(--accent); border-color:color-mix(in srgb,var(--accent) 55%,transparent); background:color-mix(in srgb,var(--accent) 9%,transparent) }
.reply-feedback [role=status] { margin-inline-start:5px; color:var(--muted); font-size:11px }
.reply-feedback form { margin-top:9px; padding:12px; border:1px solid var(--border); border-radius:12px; background:var(--soft-bg,transparent) }
.reply-feedback fieldset { display:flex; flex-wrap:wrap; gap:5px; min-width:0; margin:0; padding:0; border:0 }
.reply-feedback legend { width:100%; margin-bottom:8px; font-weight:600; font-size:12px }
.reply-feedback label { display:inline-flex; position:relative; align-items:center; min-height:26px; padding:2px 8px; border:1px solid var(--border); border-radius:99px; cursor:pointer; font-size:11px; line-height:1.3 }
.reply-feedback label input { position:absolute; opacity:0; width:1px; height:1px }
.reply-feedback label:focus-within, .reply-feedback :is(button,textarea):focus-visible { outline:2px solid var(--accent); outline-offset:2px }
.reply-feedback textarea { display:block; box-sizing:border-box; width:100%; margin:10px 0 8px; padding:8px 10px; resize:vertical; border:1px solid var(--border); border-radius:8px; background:transparent; color:inherit; font:inherit }
.reply-feedback form button { min-height:28px; padding:4px 10px; border:1px solid var(--border); border-radius:8px; font:inherit; font-weight:600; color:inherit; background:var(--soft-bg,transparent); cursor:pointer }
.reply-feedback button:disabled { opacity:.55; cursor:wait }
`;
