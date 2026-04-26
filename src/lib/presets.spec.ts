import { describe, it, expect } from 'vitest';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { loadPresets, savePresets } from './presets.js';

describe('presets loader', () => {
  it('saves and loads presets file', async () => {
    const tmp = path.join(os.tmpdir(), `presets-test-${String(Date.now())}.yml`);
    const sample = { evening: { internal: 30, 'external:1': 50 } };

    await savePresets(sample, tmp);
    const loaded = await loadPresets(tmp);

    expect(loaded).toEqual(sample);
    await fs.unlink(tmp);
  });

  it('throws when loading invalid preset data', async () => {
    const tmp = path.join(os.tmpdir(), `presets-invalid-${String(Date.now())}.yml`);
    const raw = 'evening:\n  internal:\n    brightness: not-a-number\n';

    await fs.writeFile(tmp, raw, 'utf8');

    await expect(loadPresets(tmp)).rejects.toThrow('Invalid presets file');
    await fs.unlink(tmp);
  });

  it('throws when loading a preset object with no values', async () => {
    const tmp = path.join(os.tmpdir(), `presets-empty-object-${String(Date.now())}.yml`);
    const raw = 'evening:\n  internal:\n    {}\n';

    await fs.writeFile(tmp, raw, 'utf8');

    await expect(loadPresets(tmp)).rejects.toThrow('Invalid presets file');
    await fs.unlink(tmp);
  });
});
