// Only the selected branch belongs to the current generation.
export function draftContext(history, index, angle = "") {
  return {
    take: angle.trim() || history[index]?.take || "",
    previousDrafts: history.slice(Math.max(0, index - 3), index + 1).map(entry => entry.text),
  };
}
