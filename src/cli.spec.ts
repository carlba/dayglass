import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let consoleLogMock: ReturnType<typeof vi.spyOn>;

const getDisplayStateMock = vi.fn();
const createMock = vi.fn(() => ({ getDisplayState: getDisplayStateMock }));

vi.mock('./lib/display.js', () => ({
  default: { create: createMock },
}));

const loadPresetsMock = vi.fn();
vi.mock('./lib/presets.js', () => ({
  loadPresets: loadPresetsMock,
  savePresets: vi.fn(),
}));

describe('cli list', () => {
  beforeEach(() => {
    vi.resetModules();
    consoleLogMock = vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs display state and available presets', async () => {
    getDisplayStateMock.mockResolvedValue([
      {
        id: 1,
        name: 'External Display',
        brightness: 60,
        contrast: 40,
        serial: 'EXT123',
      },
    ]);
    loadPresetsMock.mockResolvedValue({
      work: { 'external:1': 70 },
      movie: { 'external:1': { brightness: 80, contrast: 50 } },
    });

    const { listDisplaysAndPresets } = await import('./cli.js');

    await listDisplaysAndPresets({ config: 'presets.yml' });

    expect(consoleLogMock).toHaveBeenCalledWith('Displays:');
    expect(consoleLogMock).toHaveBeenCalledWith(
      '- external:1 (External Display): brightness 60%, contrast 40%'
    );
    expect(consoleLogMock).toHaveBeenCalledWith('Available presets:');
    expect(consoleLogMock).toHaveBeenCalledWith('- work');
    expect(consoleLogMock).toHaveBeenCalledWith('- movie');
    expect(loadPresetsMock).toHaveBeenCalledWith('presets.yml');
  });

  it('logs no presets when none are present', async () => {
    getDisplayStateMock.mockResolvedValue([
      {
        id: 2,
        name: 'Second Display',
        brightness: 45,
        contrast: 55,
        serial: 'EXT456',
      },
    ]);
    loadPresetsMock.mockResolvedValue({});

    const { listDisplaysAndPresets } = await import('./cli.js');

    await listDisplaysAndPresets();

    expect(consoleLogMock).toHaveBeenCalledWith('Displays:');
    expect(consoleLogMock).toHaveBeenCalledWith(
      '- external:2 (Second Display): brightness 45%, contrast 55%'
    );
    expect(consoleLogMock).toHaveBeenCalledWith('No presets available');
  });
});
