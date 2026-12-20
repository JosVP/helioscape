/** Pure unknown-input guards shared only by additive contract validators. */
export function isContractObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function hasContractKeys(
  value: Record<string, unknown>, required: readonly string[], optional: readonly string[] = [],
): boolean {
  return required.every(key => Object.hasOwn(value, key))
    && Reflect.ownKeys(value).every(key => typeof key === 'string'
      && (required.includes(key) || optional.includes(key)) && isEnumerableDataProperty(value, key));
}

function isEnumerableDataProperty(value: object, key: PropertyKey): boolean {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  return descriptor !== undefined && descriptor.enumerable === true && Object.hasOwn(descriptor, 'value');
}

export function isContractId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isContractArray(value: unknown): value is readonly unknown[] {
  if (!Array.isArray(value)) return false;
  if (Reflect.ownKeys(value).length !== value.length + 1) return false;
  for (let index = 0; index < value.length; index += 1) {
    if (!isEnumerableDataProperty(value, String(index))) return false;
  }
  return true;
}

export function isFiniteQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function isPopulationCount(value: unknown): value is number {
  return isFiniteQuantity(value) && Number.isSafeInteger(value);
}

export function isPositiveQuantity(value: unknown): value is number {
  return isFiniteQuantity(value) && value > 0;
}

export function isContractPlanetId(value: unknown): boolean {
  return typeof value === 'string' && ['mercury', 'venus', 'earth', 'mars', 'jupiter',
    'saturn', 'uranus', 'neptune', 'pluto'].includes(value);
}

export function isIdentityPopulation(value: Record<string, unknown>, allowResearchMoon = false): boolean {
  const progress = value['progress'];
  const production = isContractObject(progress) ? progress['production'] : undefined;
  return isContractId(value['id']) && isContractId(value['name'])
    && (isContractPlanetId(value['planetId']) || allowResearchMoon
      && (value['planetId'] === 'europa' || value['planetId'] === 'enceladus'))
    && isPopulationCount(value['population'])
    && isContractObject(progress) && hasContractKeys(progress, ['naturalGrowth', 'production'])
    && isRemainder(progress['naturalGrowth'])
    && isContractObject(production) && hasContractKeys(production,
      ['food', 'minerals', 'components'])
    && ['food', 'minerals', 'components'].every(resource => isRemainder(production[resource]));
}

function isRemainder(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value < 1;
}