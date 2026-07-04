import type { DestroyRef, Signal } from '@angular/core';
import { signal } from '@angular/core';

/**
 * Returns a signal that is `true` for `delayMs` milliseconds after creation,
 * then becomes `false`. Used to disable confirmation buttons briefly after a
 * dialog opens so players don't accidentally dismiss important modals.
 *
 * The internal setTimeout is automatically cleared if the component is destroyed
 * before the delay completes.
 *
 * NOTE: setTimeout is intentional here — this is purely a cosmetic UI delay,
 * not game logic, so it must not go through GameLoopService.
 */
export function useConfirmLock(destroyRef: DestroyRef, delayMs = 2000): Signal<boolean> {
  const locked = signal(true);
  const id = setTimeout(() => locked.set(false), delayMs);
  destroyRef.onDestroy(() => clearTimeout(id));
  return locked.asReadonly();
}
