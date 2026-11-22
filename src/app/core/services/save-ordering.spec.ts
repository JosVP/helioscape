// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { SaveService } from './save.service';
import { backend, cleanupNativeSaves, deferred, holdDelete, holdWrite, native, pathFor,
  savedYear, setCurrentSaveSlot, setYear, setupNativeSaves } from './save-ordering.spec-fixtures';

describe('SaveService singleton slot ordering', () => {
  let service: SaveService;
  beforeEach(() => { service = setupNativeSaves(); });
  afterEach(cleanupNativeSaves);

  it('writes the replacement last even when its backend completion is ready first', async () => {
    const oldWrite = holdWrite();
    const replacementWrite = holdWrite();
    setYear(2040);
    const oldSave = service.autosave();
    await oldWrite.started;
    service.invalidateTimeline();
    setYear(2050);
    const replacementSave = service.autosave();
    // Reverse completion would corrupt storage without the singleton slot queue.
    replacementWrite.resolve();
    await Promise.resolve();
    expect(native.writeTextFile).toHaveBeenCalledTimes(1);
    oldWrite.resolve();
    expect(await oldSave).toBe(true);
    expect(await replacementSave).toBe(true);
    expect(savedYear(0)).toBe(2050);
    expect(service.autosaveCompleted()).toBe(1);
  });

  it('drops a queued old snapshot before starting any native preparation', async () => {
    const first = holdWrite();
    const running = service.autosave();
    await first.started;
    setYear(2041);
    const stale = service.autosave();
    service.invalidateTimeline();
    setYear(2050);
    const replacement = service.autosave();
    first.resolve();
    expect(await running).toBe(true);
    expect(await stale).toBe(false);
    expect(await replacement).toBe(true);
    expect(native.mkdir).toHaveBeenCalledTimes(2);
    expect(native.writeTextFile).toHaveBeenCalledTimes(2);
    expect(savedYear(0)).toBe(2050);
    expect(service.autosaveCompleted()).toBe(1);
  });

  it('rechecks the revision after asynchronous native preparation', async () => {
    const mkdir = deferred<void>();
    const started = deferred<void>();
    native.mkdir.mockImplementationOnce(() => { started.resolve(); return mkdir.promise; });
    const saving = service.save(1);
    await started.promise;
    service.invalidateTimeline();
    mkdir.resolve();
    expect(await saving).toBe(false);
    expect(native.writeTextFile).not.toHaveBeenCalled();
    expect(setCurrentSaveSlot).not.toHaveBeenCalled();
    expect(service.error()).toBeNull();
  });

  it('preserves save invocation order within an unchanged timeline', async () => {
    const first = holdWrite();
    setYear(2041);
    const saving = service.save(1);
    await first.started;
    setYear(2042);
    const latest = service.save(1);
    first.resolve();
    expect(await saving).toBe(true);
    expect(await latest).toBe(true);
    expect(savedYear(1)).toBe(2042);
  });

  it('lets other slots progress while one slot is blocked', async () => {
    const first = holdWrite();
    const blocked = service.save(1);
    await first.started;
    expect(await service.save(2)).toBe(true);
    expect(savedYear(2)).toBe(2040);
    first.resolve();
    expect(await blocked).toBe(true);
  });

  it('runs save, delete, then newer save in order without resurrecting the old snapshot', async () => {
    const write = holdWrite();
    const removing = holdDelete();
    const oldSave = service.save(1);
    await write.started;
    const deletion = service.delete(1);
    setYear(2050);
    const latest = service.save(1);
    expect(native.remove).not.toHaveBeenCalled();
    write.resolve();
    await removing.started;
    expect(await oldSave).toBe(true);
    expect(native.writeTextFile).toHaveBeenCalledTimes(1);
    removing.resolve();
    expect(await deletion).toBe(true);
    expect(await latest).toBe(true);
    expect(savedYear(1)).toBe(2050);
  });

  it('keeps a slot deleted when delete follows an in-flight save', async () => {
    const write = holdWrite();
    const saving = service.save(1);
    await write.started;
    const deletion = service.delete(1);
    write.resolve();
    expect(await saving).toBe(true);
    expect(await deletion).toBe(true);
    expect(backend.has(pathFor(1))).toBe(false);
  });
});