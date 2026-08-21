import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrreryAnimationController } from './orrery-animation-controller';

describe('OrreryAnimationController', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('renders synchronously again when restarted after being hidden', () => {
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const renderFrame = vi.fn();
    const controller = new OrreryAnimationController(() => null, renderFrame);

    controller.start();
    controller.stop();
    controller.start();

    expect(renderFrame).toHaveBeenCalledTimes(2);
    expect(renderFrame).toHaveBeenNthCalledWith(1, 1);
    expect(renderFrame).toHaveBeenNthCalledWith(2, 1);
  });
});