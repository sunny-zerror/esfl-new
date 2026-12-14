// The candidate's answers, kept for the life of the browser tab so reopening a
// job or talent pool form doesn't mean typing everything again.
// sessionStorage can be unavailable (private mode, blocked storage), so every access is guarded.
const KEY = "esfl:candidate-draft";

export function loadDraft() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

export function saveDraft(values) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...loadDraft(), ...values }));
  } catch {
    // Not saved; the form still works
  }
}
