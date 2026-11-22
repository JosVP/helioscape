/** FIFO storage access per slot; owned by the root SaveService, not a shell lifetime. */
export class SaveSlotQueue {
  private readonly tails = new Map<number, Promise<void>>();

  run<T>(slot: number, operation: () => Promise<T>): Promise<T> {
    const result = (this.tails.get(slot) ?? Promise.resolve()).then(operation);
    // A failed operation rejects its caller, never the next operation in this slot.
    const tail = result.then(() => undefined, () => undefined);
    this.tails.set(slot, tail);
    void tail.then(() => {
      if (this.tails.get(slot) === tail) this.tails.delete(slot);
    });
    return result;
  }
}