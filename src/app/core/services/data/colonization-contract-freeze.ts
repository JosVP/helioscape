/** Freeze descendants even when a caller supplied an already shallow-frozen parent. */
export function freezeColonizationContracts<T>(value: T, seen = new WeakSet<object>()): T {
  if (typeof value !== 'object' || value === null || seen.has(value)) return value;
  seen.add(value);
  Object.values(value).forEach((child: unknown) => freezeColonizationContracts(child, seen));
  return Object.freeze(value);
}