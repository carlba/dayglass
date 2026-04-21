import { describe, it, expect, vi } from 'vitest';
import * as exec from './exec.js';
import DisplayController from './display.js';

describe('DisplayController.buildPresetFromDisplays', () => {
  it('builds a preset from builtin and external display states', () => {
    const displays = [
      {
        serial: 'builtin-123',
        edidName: 'Built-in Retina Display',
        brightness: 42,
        contrast: 61,
      },
      {
        serial: 'external-abc',
        id: 1,
        name: 'LG UltraFine',
        brightness: 80,
        contrast: 48,
      },
      {
        serial: 'external-def',
        id: 2,
        name: 'Dell',
        brightness: 31,
      },
    ];

    const preset = DisplayController.buildPresetFromDisplays(displays);

    expect(preset).toEqual({
      internal: {
        brightness: 42,
        contrast: 61,
      },
      'external:1': {
        brightness: 80,
        contrast: 48,
      },
      'external:2': {
        brightness: 31,
      },
    });
  });

  it('resolves numeric external indexes from external-only displays', async () => {
    interface DisplayEntry {
      serial: string;
      id?: number;
      name?: string;
      edidName?: string;
      brightness?: number;
      contrast?: number;
    }

    const controller = Object.create(DisplayController.prototype) as DisplayController;
    const displays: DisplayEntry[] = [
      {
        serial: 'builtin-abc',
        edidName: 'Built-in Retina Display',
        brightness: 30,
        contrast: 40,
      },
      {
        serial: 'external-1',
        id: 1,
        name: 'External One',
        brightness: 60,
        contrast: 70,
      },
      {
        serial: 'external-2',
        id: 2,
        name: 'External Two',
        brightness: 80,
      },
    ];

    const getSpy = vi
      .spyOn(
        DisplayController.prototype as unknown as {
          getLunarDisplaysJson: () => Promise<DisplayEntry[]>;
        },
        'getLunarDisplaysJson'
      )
      .mockResolvedValue(displays);
    const runSpy = vi.spyOn(exec, 'runCommand').mockResolvedValue('');

    await controller.setExternalBrightness(1, 55);

    expect(runSpy).toHaveBeenCalledWith('lunar', ['displays', 'external-1', 'brightness', '55']);

    getSpy.mockRestore();
    runSpy.mockRestore();
  });
});
