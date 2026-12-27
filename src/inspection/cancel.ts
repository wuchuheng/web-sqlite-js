export function cancelled() {
  const error = new Error("SQL inspection cancelled.");
  error.name = "AbortError";
  return error;
}
