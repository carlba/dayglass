import { describe, it, expect } from 'vitest';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { loadPresets, savePresets } from './presets.js';

describe('presets loader', () => {
  it('saves and loads presets file', async () => {
    const tmp = path.join(os.tmpdir(), `presets-test-${Date.now()}.yml`);
    const sample = { evening: { internal: 30, 'external:1': 50 } };

    await savePresets(sample, tmp);
    const loaded = await loadPresets(tmp);

    expect(loaded).toEqual(sample);
    await fs.unlink(tmp);
  });
});
