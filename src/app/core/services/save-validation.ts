/** Small runtime schema primitives. These validate; they never repair persisted data. */
export type SaveValidator = (value: unknown) => boolean;
export const text: SaveValidator = (value) => typeof value === 'string';
export const number: SaveValidator = (value) => typeof value === 'number' && Number.isFinite(value);
export const boolean: SaveValidator = (value) => typeof value === 'boolean';
export const object: SaveValidator = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
export const optional = (check: SaveValidator): SaveValidator => (value) => value === undefined || check(value);
export const nullable = (check: SaveValidator): SaveValidator => (value) => value === null || check(value);
export const oneOf = (...values: readonly unknown[]): SaveValidator => (value) => values.includes(value);
export const array = (check: SaveValidator): SaveValidator => (value) => Array.isArray(value) && value.every(check);
export const record = (check: SaveValidator): SaveValidator => (value) => object(value) &&
  Object.entries(value as Record<string, unknown>).every(([key, item]) =>
    !['__proto__', 'constructor', 'prototype'].includes(key) && check(item));
export const shape = (fields: Readonly<Record<string, SaveValidator>>): SaveValidator => (value) => {
  if (!object(value)) return false;
  const data = value as Record<string, unknown>;
  return Object.keys(data).every((key) => Object.hasOwn(fields, key)) &&
    Object.entries(fields).every(([key, check]) => check(Object.hasOwn(data, key) ? data[key] : undefined));
};
export const strings = array(text);
export const resources = shape({ commonOre: number, rareMetals: number, polarVolatiles: number });
export const destination = oneOf('mars', 'venus', 'titan', 'europa', 'enceladus', 'ganymede', 'callisto',
  'asteroid_belt', 'jupiter', 'saturn', 'uranus', 'neptune');
export const planetId = oneOf('mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn',
  'uranus', 'neptune', 'pluto');
export const jsonValue: SaveValidator = (value) => value === null || text(value) || number(value) ||
  boolean(value) || (Array.isArray(value) ? value.every(jsonValue) : record(jsonValue)(value));