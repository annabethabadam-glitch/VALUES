/** Conservative event allowlist. Never forward arbitrary request, user, log or context data. */
export function scrubEvent<
  T extends { exception?: { values?: { value?: string }[] } },
>(event: T): T {
  const allowed = new Set([
    "event_id",
    "timestamp",
    "platform",
    "level",
    "environment",
    "release",
    "exception",
  ]);
  for (const key of Object.keys(event))
    if (!allowed.has(key)) Reflect.deleteProperty(event, key);
  for (const error of event.exception?.values ?? []) {
    // Source context and frame locals may contain secrets; re-enable sanitized stack traces only after a dedicated privacy review.
    for (const key of Object.keys(error)) Reflect.deleteProperty(error, key);
    error.value = "Application exception (details redacted)";
  }
  return event;
}
