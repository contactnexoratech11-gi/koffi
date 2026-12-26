/** Dictionnaire aplati : { "home.discover": "…", "booking.steps.0": "…" }. */
export function flatten(value: unknown, path = ""): Record<string, string> {
  if (typeof value === "string") return { [path]: value };
  return Object.assign({}, ...Object.entries(value as object).map(([k, v]) => flatten(v, path ? `${path}.${k}` : k)));
}

export function withOverrides<T>(base: T, prefix: string, overrides: Record<string, string>): T {
  const walk = (value: unknown, path: string): unknown => {
    if (typeof value === "string") return overrides[path] || value;
    if (Array.isArray(value)) return value.map((v, i) => walk(v, `${path}.${i}`));
    return Object.fromEntries(Object.entries(value as object).map(([k, v]) => [k, walk(v, `${path}.${k}`)]));
  };
  return walk(base, prefix) as T;
}
