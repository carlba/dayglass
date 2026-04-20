import fs from 'fs/promises';
import path from 'path';
import yaml from 'js-yaml';
import envPaths from 'env-paths';
import { z } from 'zod';
import logger from '../logger.js';

const presetsSchema = z.record(
  z.string(),
  z.record(
    z.string(),
    z.union([
      z.coerce.number(),
      z
        .object({
          brightness: z.coerce.number().optional(),
          contrast: z.coerce.number().optional(),
        })
        .refine(value => value.brightness !== undefined || value.contrast !== undefined, {
          message: 'Preset object must include brightness and/or contrast',
        }),
    ])
  )
);

export type PresetValue = z.infer<typeof presetsSchema>[string][string];
export type Presets = z.infer<typeof presetsSchema>;

const paths = envPaths('dayglass');
const defaultDir = paths.config;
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

    const result = presetsSchema.safeParse(parsed);

    if (!result.success) {
      throw new Error(`Invalid presets file: ${result.error.message}`);
    }

    return result.data;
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

  const result = presetsSchema.safeParse(presets);

  if (!result.success) {
    throw new Error(`Invalid presets data: ${result.error.message}`);
  }

  await ensureDir(path.dirname(fp));
  const dump = yaml.dump(result.data);

  await fs.writeFile(fp, dump, 'utf8');
}
