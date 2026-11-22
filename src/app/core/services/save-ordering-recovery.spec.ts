// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { SaveService } from './save.service';
import { currentSaveFixture } from './save.spec-fixtures';
import { backend, cleanupNativeSaves, deferred, holdDelete, holdWrite, hydrate, native, pathFor,
  savedYear, setYear, setupNativeSaves } from './save-ordering.spec-fixtures';

describe('SaveService queued reads and recovery', () => {
  let service: SaveService;
  beforeEach(() => { service = setupNativeSaves(); });
  afterEach(cleanupNativeSaves);

  it('allows an already queued save to succeed after a write fails', async () => {
    const first = holdWrite();
    const failed = service.save(1);
    await first.started;
    setYear(2050);
    const recovery = service.save(1);
    first.reject(new Error('write denied'));
    expect(await failed).toBe(false);
    expect(await recovery).toBe(true);
    expect(savedYear(1)).toBe(2050);
    // A new successful retry clears the surfaced storage error.
    expect(await service.save(1)).toBe(true);
    expect(service.error()).toBeNull();
  });

  it('allows an already queued save to succeed after delete fails', async () => {
    backend.set(pathFor(1), JSON.stringify(currentSaveFixture()));
    const removing = holdDelete();
    const failed = service.delete(1);
    await removing.started;
    setYear(2050);
    const recovery = service.save(1);
    removing.reject(new Error('remove denied'));
    expect(await failed).toBe(false);
    expect(await recovery).toBe(true);
    expect(savedYear(1)).toBe(2050);
  });

  it('allows queued delete to succeed after a write fails', async () => {
    backend.set(pathFor(1), JSON.stringify(currentSaveFixture()));
    const write = holdWrite();
    const failed = service.save(1);
    await write.started;
    const deletion = service.delete(1);
    write.reject(new Error('write denied'));
    expect(await failed).toBe(false);
    expect(await deletion).toBe(true);
    expect(backend.has(pathFor(1))).toBe(false);
  });

  it('reads metadata and loads only after a pending same-slot write completes', async () => {
    backend.set(pathFor(1), '{partial native write');
    const write = holdWrite();
    setYear(2050);
    const saving = service.save(1);
    await write.started;
    const info = service.getSlotInfo(1);
    const loading = service.load(1);
    expect(native.readTextFile).not.toHaveBeenCalled();
    expect(hydrate).not.toHaveBeenCalled();
    write.resolve();
    expect(await saving).toBe(true);
    expect(await info).toMatchObject({ exists: true, gameYear: 2050 });
    expect(await loading).toBe(true);
    expect(hydrate).toHaveBeenCalledWith(expect.objectContaining({ gameYear: 2050 }));
  });

  it('runs a queued read after deletion rather than loading the deleted state', async () => {
    backend.set(pathFor(1), JSON.stringify(currentSaveFixture()));
    const removing = holdDelete();
    const deletion = service.delete(1);
    await removing.started;
    const loading = service.load(1);
    removing.resolve();
    expect(await deletion).toBe(true);
    expect(await loading).toBe(false);
    expect(hydrate).not.toHaveBeenCalled();
  });

  it('invalidates an old save queued behind a same-slot load', async () => {
    const write = holdWrite();
    setYear(2050);
    const saving = service.save(1);
    await write.started;
    const loading = service.load(1);
    setYear(2040);
    const stale = service.save(1);
    write.resolve();
    expect(await saving).toBe(true);
    expect(await loading).toBe(true);
    expect(await stale).toBe(false);
    expect(native.writeTextFile).toHaveBeenCalledTimes(1);
    expect(savedYear(1)).toBe(2050);
  });

  it('does not hydrate a delayed read after another campaign replaces it', async () => {
    backend.set(pathFor(1), JSON.stringify(currentSaveFixture()));
    const read = deferred<string>();
    const started = deferred<void>();
    native.readTextFile.mockImplementationOnce(() => { started.resolve(); return read.promise; });
    const loading = service.load(1);
    await started.promise;
    service.invalidateTimeline();
    read.resolve(JSON.stringify(currentSaveFixture()));
    expect(await loading).toBe(false);
    expect(hydrate).not.toHaveBeenCalled();
    expect(service.error()).toBeNull();
  });

  it('does not poison later mutations when a read rejects', async () => {
    backend.set(pathFor(1), JSON.stringify(currentSaveFixture()));
    native.readTextFile.mockRejectedValueOnce(new Error('read denied'));
    const reading = service.getSlotInfo(1);
    setYear(2050);
    const saving = service.save(1);
    expect(await reading).toMatchObject({ error: 'unavailable' });
    expect(await saving).toBe(true);
    expect(savedYear(1)).toBe(2050);
  });
});