/**
 * How many answers each form had when its answers were last opened in this
 * browser. The difference with the count now is what the app calls "new".
 */
const KEY = "ff-seen-answers";

export type SeenAnswers = Record<string, number>;

export function readSeen(): SeenAnswers {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as SeenAnswers;
  } catch {
    return {};
  }
}

function write(seen: SeenAnswers) {
  try {
    localStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    // Without storage, nothing is marked as new.
  }
}

export function markSeen(formId: string, count: number) {
  write({ ...readSeen(), [formId]: count });
}

/** Starts counting for forms this browser has not met. What they have now is not new. */
export function meetForms(forms: { id: string; responseCount: number }[]) {
  const seen = readSeen();
  const next = { ...seen };
  for (const f of forms) next[f.id] ??= f.responseCount;
  write(next);
  return next;
}

export function countNew(seen: SeenAnswers, formId: string, count: number) {
  return Math.max(0, count - (seen[formId] ?? count));
}
