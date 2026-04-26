#!/usr/bin/env node
import fs from 'fs/promises';
import { Command } from 'commander';
import { fileURLToPath } from 'url';
import DisplayController from './lib/display.js';
import { loadPresets, savePresets } from './lib/presets.js';

const program = new Command();

program.name('dayglass').description('macOS display brightness controller');

interface CLIOptions {
  dryRun?: boolean;
  config?: string;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

program
  .command('set-internal')
  .argument('<percent>', 'brightness percent 0-100')
  .option('--dry-run', 'do not execute')
  .action(async (percentStr: string, opts: CLIOptions) => {
    const percent = Number(percentStr);
    const display = await DisplayController.create();

    if (Number.isNaN(percent)) {
      console.error('Invalid percent');
      process.exit(1);
    }
    if (opts.dryRun) {
      console.log(`[dry-run] set internal -> ${String(percent)}`);
      return;
    }
    try {
      await display.setInternalBrightness(percent);
      console.log(`internal brightness set to ${String(percent)}%`);
    } catch (err: unknown) {
      console.error(errorMessage(err));
      process.exit(2);
    }
  });

program
  .command('set-external')
  .argument('<index>', 'external display index (1-based)')
  .argument('<percent>', 'brightness percent 0-100')
  .option('--dry-run', 'do not execute')
  .action(async (indexStr: string, percentStr: string, opts: CLIOptions) => {
    const index = Number(indexStr);
    const percent = Number(percentStr);
    const display = await DisplayController.create();

    if (Number.isNaN(index) || Number.isNaN(percent)) {
      console.error('Invalid args');
      process.exit(1);
    }
    if (opts.dryRun) {
      console.log(`[dry-run] set external ${String(index)} -> ${String(percent)}`);
      return;
    }
    try {
      const serial = await display.setExternalBrightness(index, percent);
      console.log(
        `external ${String(index)} brightness set to ${String(percent)}% (serial ${serial})`
      );
    } catch (err: unknown) {
      console.error(errorMessage(err));
      process.exit(2);
    }
  });

program
  .command('set-internal-contrast')
  .argument('<percent>', 'contrast percent 0-100')
  .option('--dry-run', 'do not execute')
  .action(async (percentStr: string, opts: CLIOptions) => {
    const percent = Number(percentStr);
    const display = await DisplayController.create();

    if (Number.isNaN(percent)) {
      console.error('Invalid percent');
      process.exit(1);
    }
    if (opts.dryRun) {
      console.log(`[dry-run] set internal contrast -> ${String(percent)}`);
      return;
    }
    try {
      await display.setInternalContrast(percent);
      console.log(`internal contrast set to ${String(percent)}%`);
    } catch (err: unknown) {
      console.error(errorMessage(err));
      process.exit(2);
    }
  });

program
  .command('set-external-contrast')
  .argument('<index>', 'external display index (1-based)')
  .argument('<percent>', 'contrast percent 0-100')
  .option('--dry-run', 'do not execute')
  .action(async (indexStr: string, percentStr: string, opts: CLIOptions) => {
    const index = Number(indexStr);
    const percent = Number(percentStr);
    const display = await DisplayController.create();

    if (Number.isNaN(index) || Number.isNaN(percent)) {
      console.error('Invalid args');
      process.exit(1);
    }
    if (opts.dryRun) {
      console.log(`[dry-run] set external ${String(index)} contrast -> ${String(percent)}`);
      return;
    }
    try {
      const serial = await display.setExternalContrast(index, percent);
      console.log(
        `external ${String(index)} contrast set to ${String(percent)}% (serial ${serial})`
      );
    } catch (err: unknown) {
      console.error(errorMessage(err));
      process.exit(2);
    }
  });

program
  .command('apply-preset')
  .argument('<preset>', 'preset name')
  .option('-c, --config <file>', 'presets YAML file')
  .option('--dry-run', 'do not execute')
  .action(async (presetName: string, opts: CLIOptions) => {
    try {
      const all = await loadPresets(opts.config);
      const display = await DisplayController.create();

      if (!Object.prototype.hasOwnProperty.call(all, presetName)) {
        console.error(`Preset not found: ${presetName}`);
        process.exit(1);
      }
      const preset = all[presetName] as Record<string, unknown>;

      for (const selector of Object.keys(preset)) {
        const rawValue = preset[selector];

        // Support two preset value shapes:
        //  - number => brightness
        //  - object { brightness?: number, contrast?: number }
        if (typeof rawValue === 'number') {
          const num = rawValue;

          if (opts.dryRun) {
            console.log(`[dry-run] ${selector} brightness -> ${String(num)}`);
          } else {
            await display.setBrightnessFor(selector, num);
            console.log(`Applied ${selector} brightness -> ${String(num)}`);
          }
        } else if (typeof rawValue === 'object' && rawValue !== null) {
          const obj = rawValue as Record<string, unknown>;

          if ('brightness' in obj && typeof obj.brightness === 'number') {
            const num = obj.brightness;

            if (opts.dryRun) {
              console.log(`[dry-run] ${selector} brightness -> ${String(num)}`);
            } else {
              await display.setBrightnessFor(selector, num);
              console.log(`Applied ${selector} brightness -> ${String(num)}`);
            }
          }
          if ('contrast' in obj && typeof obj.contrast === 'number') {
            const num = obj.contrast;

            if (opts.dryRun) {
              console.log(`[dry-run] ${selector} contrast -> ${String(num)}`);
            } else {
              await display.setContrastFor(selector, num);
              console.log(`Applied ${selector} contrast -> ${String(num)}`);
            }
          }
          continue;
        }

        console.warn(`Skipping invalid value for ${selector}`);
      }
    } catch (err: unknown) {
      console.error(errorMessage(err));
      process.exit(2);
    }
  });

program
  .command('save-preset')
  .argument('<preset>', 'preset name')
  .option('-c, --config <file>', 'presets YAML file')
  .option('--dry-run', 'do not execute')
  .action(async (presetName: string, opts: CLIOptions) => {
    try {
      const all = await loadPresets(opts.config);
      const display = await DisplayController.create();
      const preset = await display.getCurrentPreset();

      if (Object.keys(preset).length === 0) {
        console.error('Unable to determine any display state to save');
        process.exit(1);
      }

      all[presetName] = preset;

      if (opts.dryRun) {
        console.log(`[dry-run] save preset ${presetName}`);
        return;
      }

      await savePresets(all, opts.config);
      console.log(`Saved preset ${presetName}`);
    } catch (err: unknown) {
      console.error(errorMessage(err));
      process.exit(2);
    }
  });

interface CLIListOptions {
  config?: string;
}

export async function listDisplaysAndPresets(opts?: CLIListOptions): Promise<void> {
  const display = await DisplayController.create();
  const displays = await display.getDisplayState();
  const builtin = displays.find(
    entry =>
      (typeof entry.edidName === 'string' && /built-?in/i.test(entry.edidName)) ||
      (typeof entry.name === 'string' && /built-?in/i.test(entry.name)) ||
      /built-?in/i.test(entry.serial)
  );

  console.log('Displays:');
  displays.forEach((entry, index) => {
    const selector =
      entry === builtin
        ? 'internal'
        : typeof entry.id === 'number'
          ? `external:${String(entry.id)}`
          : `external:${String(index + 1)}`;
    const name = entry.name ?? entry.edidName ?? entry.serial;
    const brightness =
      entry.brightness == null ? 'unknown' : `${String(Math.round(entry.brightness))}%`;
    const contrast = entry.contrast == null ? 'unknown' : `${String(Math.round(entry.contrast))}%`;

    console.log(`- ${selector} (${name}): brightness ${brightness}, contrast ${contrast}`);
  });

  const presets = await loadPresets(opts?.config);
  const presetNames = Object.keys(presets);

  if (presetNames.length === 0) {
    console.log('No presets available');
    return;
  }

  console.log('Available presets:');
  presetNames.forEach(name => {
    console.log(`- ${name}`);
  });
}

program
  .command('list')
  .description('Show brightness and contrast for all detected displays')
  .option('-c, --config <file>', 'presets YAML file')
  .action(async (opts: CLIListOptions) => {
    try {
      await listDisplaysAndPresets(opts);
    } catch (err: unknown) {
      console.error(errorMessage(err));
      process.exit(2);
    }
  });

async function main() {
  await program.parseAsync(process.argv).catch((err: unknown) => {
    console.error(String(err));
    process.exit(1);
  });
}

async function isMainModule(): Promise<boolean> {
  const currentFile = fileURLToPath(import.meta.url);
  const resolvedFile = await fs.realpath(currentFile);
  const argvCandidates = [process.argv[1], process.argv[2]].filter((value): value is string =>
    Boolean(value)
  );

  for (const candidate of argvCandidates) {
    try {
      if ((await fs.realpath(candidate)) === resolvedFile) {
        return true;
      }
    } catch {
      // Ignore invalid candidate paths.
    }
  }

  return false;
}

if (await isMainModule()) {
  await main();
}
