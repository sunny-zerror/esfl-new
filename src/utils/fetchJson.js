// fetch() for our JSON API routes: resolves with the parsed body, or throws an Error
// carrying the route's user-facing `error` message and the HTTP status.
export async function fetchJson(url, options) {
  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new Error("Couldn't connect. Please check your internet connection and try again.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data.error ||
      (res.status === 413
        ? "This file is too large to upload. Please choose a smaller file."
        : "Something went wrong. Please try again.");
    throw Object.assign(new Error(message), { status: res.status });
  }
  return data;
}
