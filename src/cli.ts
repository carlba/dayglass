#!/usr/bin/env node
import { Command } from 'commander';
import logger from './logger.js';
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
      logger.error('Invalid percent');
      process.exit(1);
    }
    if (opts.dryRun) {
      console.log(`[dry-run] set internal -> ${percent}`);
      return;
    }
    try {
      await display.setInternalBrightness(percent);
      console.log(`internal brightness set to ${percent}%`);
    } catch (err: unknown) {
      logger.error(errorMessage(err));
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
      logger.error('Invalid args');
      process.exit(1);
    }
    if (opts.dryRun) {
      console.log(`[dry-run] set external ${index} -> ${percent}`);
      return;
    }
    try {
      await display.setExternalBrightness(index, percent);
      console.log(`external ${index} brightness set to ${percent}%`);
    } catch (err: unknown) {
      logger.error(errorMessage(err));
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
      logger.error('Invalid percent');
      process.exit(1);
    }
    if (opts.dryRun) {
      console.log(`[dry-run] set internal contrast -> ${percent}`);
      return;
    }
    try {
      await display.setInternalContrast(percent);
      console.log(`internal contrast set to ${percent}%`);
    } catch (err: unknown) {
      logger.error(errorMessage(err));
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
      logger.error('Invalid args');
      process.exit(1);
    }
    if (opts.dryRun) {
      console.log(`[dry-run] set external ${index} contrast -> ${percent}`);
      return;
    }
    try {
      await display.setExternalContrast(index, percent);
      console.log(`external ${index} contrast set to ${percent}%`);
    } catch (err: unknown) {
      logger.error(errorMessage(err));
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
      const preset = all[presetName];
      const display = await DisplayController.create();

      if (!preset) {
        logger.error(`Preset not found: ${presetName}`);
        process.exit(1);
      }
      for (const [selector, rawValue] of Object.entries(preset) as [string, unknown][]) {
        // Support two preset value shapes:
        //  - number or numeric-string => brightness
        //  - object { brightness?: number, contrast?: number }
        if (
          typeof rawValue === 'number' ||
          (typeof rawValue === 'string' &&
            rawValue.trim() !== '' &&
            !Number.isNaN(Number(rawValue)))
        ) {
          const num = Number(rawValue);

          if (opts.dryRun) {
            console.log(`[dry-run] ${selector} brightness -> ${num}`);
          } else {
            await display.setBrightnessFor(selector, num);
            console.log(`Applied ${selector} brightness -> ${num}`);
          }
          continue;
        }

        if (typeof rawValue === 'object' && rawValue !== null) {
          const obj = rawValue as Record<string, unknown>;

          if ('brightness' in obj && typeof obj.brightness === 'number') {
            const num = obj.brightness as number;

            if (opts.dryRun) {
              console.log(`[dry-run] ${selector} brightness -> ${num}`);
            } else {
              await display.setBrightnessFor(selector, num);
              console.log(`Applied ${selector} brightness -> ${num}`);
            }
          }
          if ('contrast' in obj && typeof obj.contrast === 'number') {
            const num = obj.contrast as number;

            if (opts.dryRun) {
              console.log(`[dry-run] ${selector} contrast -> ${num}`);
            } else {
              await display.setContrastFor(selector, num);
              console.log(`Applied ${selector} contrast -> ${num}`);
            }
          }
          continue;
        }

        console.warn(`Skipping invalid value for ${selector}`);
      }
    } catch (err: unknown) {
      logger.error(errorMessage(err));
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
        logger.error('Unable to determine any display state to save');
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
      logger.error(errorMessage(err));
      process.exit(2);
    }
  });

program
  .command('list')
  .description('Show brightness and contrast for all detected displays')
  .action(async () => {
    try {
      const display = await DisplayController.create();
      const displays = await display.getDisplayState();
      const builtin = displays.find(
        entry =>
          (entry.edidName && /built-?in/i.test(entry.edidName)) ||
          (entry.name && /built-?in/i.test(entry.name)) ||
          /built-?in/i.test(entry.serial)
      );

      console.log('Displays:');
      displays.forEach((entry, index) => {
        const selector =
          entry === builtin
            ? 'internal'
            : typeof entry.id === 'number'
              ? `external:${entry.id}`
              : `external:${index + 1}`;
        const name = entry.name ?? entry.edidName ?? entry.serial;
        const brightness =
          entry.brightness == null ? 'unknown' : `${Math.round(entry.brightness)}%`;
        const contrast = entry.contrast == null ? 'unknown' : `${Math.round(entry.contrast)}%`;

        console.log(`- ${selector} (${name}): brightness ${brightness}, contrast ${contrast}`);
      });
    } catch (err: unknown) {
      logger.error(errorMessage(err));
      process.exit(2);
    }
  });

async function main() {
  await program.parseAsync(process.argv).catch(err => {
    logger.error(String(err));
    process.exit(1);
  });
}

await main();
