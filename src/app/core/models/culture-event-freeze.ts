/** Freeze all descendants, including children of shallow-frozen authored values. */
export function freezeCultureValue<T>(value: T, seen = new WeakSet<object>()): T {
  if (typeof value !== 'object' || value === null || seen.has(value)) return value;
  seen.add(value);
  Object.values(value).forEach((child: unknown) => freezeCultureValue(child, seen));
  return Object.freeze(value);
}