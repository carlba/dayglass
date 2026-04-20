import fs from 'fs/promises';
import path from 'path';
import yaml from 'js-yaml';
import envPaths from 'env-paths';
import logger from '../logger.js';

export type PresetValue = number | Record<string, number>;
export type Presets = Record<string, Record<string, PresetValue>>;

const paths = envPaths('dayglass');
const defaultDir = paths.config;

console.log(defaultDir);
const defaultFile = path.join(defaultDir, 'presets.yml');

async function ensureDir(dir: string) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (err: unknown) {
    logger.debug({ err }, `Failed to ensure directory exists: ${dir}`);
    throw err;
  }
}

export async function loadPresets(filePath?: string): Promise<Presets> {
  const fp = filePath ?? defaultFile;

  try {
    const raw = await fs.readFile(fp, 'utf8');
    const parsed = yaml.load(raw) as unknown;

    if (!parsed || typeof parsed !== 'object') {
      return {};
    }
    return parsed as Presets;
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: unknown }).code === 'ENOENT'
    ) {
      return {};
    }
    throw err;
  }
}

export async function savePresets(presets: Presets, filePath?: string): Promise<void> {
  const fp = filePath ?? defaultFile;

  await ensureDir(path.dirname(fp));
  const dump = yaml.dump(presets);

  await fs.writeFile(fp, dump, 'utf8');
}
