import { commandExists, runCommand } from './exec.js';

const LUNAR_CLI_MISSING =
  '`lunar` CLI not found; please install Lunar and ensure `lunar` is on your PATH';

interface DisplayEntry {
  serial: string;
  id?: number;
  name?: string;
  edidName?: string;
  brightness?: number;
  contrast?: number;
}

export class DisplayController {
  private constructor() {
    // Private constructor forces callers to use DisplayController.create()
  }

  private findBuiltinDisplay(list: DisplayEntry[]): DisplayEntry | undefined {
    return list.find(
      entry =>
        (typeof entry.edidName === 'string' && /built-?in/i.test(entry.edidName)) ||
        (typeof entry.name === 'string' && /built-?in/i.test(entry.name)) ||
        /built-?in/i.test(entry.serial)
    );
  }

  static buildPresetFromDisplays(displays: DisplayEntry[]): Record<string, Record<string, number>> {
    const preset: Record<string, Record<string, number>> = {};
    const builtin = displays.find(
      entry =>
        (typeof entry.edidName === 'string' && /built-?in/i.test(entry.edidName)) ||
        (typeof entry.name === 'string' && /built-?in/i.test(entry.name)) ||
        /built-?in/i.test(entry.serial)
    );

    if (builtin) {
      const value: Record<string, number> = {};

      if (typeof builtin.brightness === 'number') {
        value.brightness = Math.round(builtin.brightness);
      }
      if (typeof builtin.contrast === 'number') {
        value.contrast = Math.round(builtin.contrast);
      }
      if (Object.keys(value).length > 0) {
        preset.internal = value;
      }
    }

    const externalDisplays = displays.filter(display => display !== builtin);

    externalDisplays.forEach((display, index) => {
      const value: Record<string, number> = {};

      if (typeof display.brightness === 'number') {
        value.brightness = Math.round(display.brightness);
      }
      if (typeof display.contrast === 'number') {
        value.contrast = Math.round(display.contrast);
      }
      if (Object.keys(value).length > 0) {
        preset[`external:${String(index + 1)}`] = value;
      }
    });

    return preset;
  }

  async getCurrentPreset(): Promise<Record<string, Record<string, number>>> {
    const displays = await this.getLunarDisplaysJson();

    return DisplayController.buildPresetFromDisplays(displays);
  }

  static async create(): Promise<DisplayController> {
    if (!(await commandExists('lunar'))) {
      throw new Error(LUNAR_CLI_MISSING);
    }
    return new DisplayController();
  }

  private getExternalDisplays(list: DisplayEntry[]): DisplayEntry[] {
    const builtin = this.findBuiltinDisplay(list);

    return list.filter(display => display !== builtin);
  }

  private async getLunarDisplaysJson(): Promise<DisplayEntry[]> {
    const out = await runCommand('lunar', ['displays', '-j']);
    const parsed = JSON.parse(out) as unknown;

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return [];
    }
    const recs = parsed as Record<string, unknown>;

    return Object.entries(recs).map(([serial, displayInfo]) => {
      const obj =
        typeof displayInfo === 'object' && displayInfo !== null
          ? (displayInfo as Record<string, unknown>)
          : {};
      const id = typeof obj.id === 'number' ? obj.id : undefined;
      const name = typeof obj.name === 'string' ? obj.name : undefined;
      const edidName = typeof obj.edidName === 'string' ? obj.edidName : undefined;
      const brightness = typeof obj.brightness === 'number' ? obj.brightness : undefined;
      const contrast = typeof obj.contrast === 'number' ? obj.contrast : undefined;

      return { serial, id, name, edidName, brightness, contrast };
    });
  }

  async getDisplayState(): Promise<DisplayEntry[]> {
    return this.getLunarDisplaysJson();
  }

  async setInternalContrast(percent: number): Promise<void> {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));

    await runCommand('lunar', ['displays', 'builtin', 'contrast', String(clamped)]);
  }

  async getInternalContrast(): Promise<number> {
    const list = await this.getLunarDisplaysJson();
    const builtin = this.findBuiltinDisplay(list);

    if (builtin && typeof builtin.contrast === 'number') {
      return Math.round(builtin.contrast);
    }
    const out = await runCommand('lunar', ['displays', 'builtin', 'contrast']).catch(() => '');
    const match = /contrast\s*:?\s*([0-9.]+)/i.exec(out);

    if (match) {
      return Math.round(Number(match[1]));
    }
    throw new Error('Unable to determine internal contrast via Lunar');
  }

  async setInternalBrightness(percent: number): Promise<void> {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));

    await runCommand('lunar', ['displays', 'builtin', 'brightness', String(clamped)]);
  }

  async getInternalBrightness(): Promise<number> {
    // Prefer JSON and parsed brightness
    const list = await this.getLunarDisplaysJson();
    const builtin = this.findBuiltinDisplay(list);

    if (builtin && typeof builtin.brightness === 'number') {
      return Math.round(builtin.brightness);
    }
    const out = await runCommand('lunar', ['displays', 'builtin', 'brightness']).catch(() => '');
    const match = /brightness\s*:?\s*([0-9.]+)/i.exec(out);

    if (match) {
      return Math.round(Number(match[1]));
    }
    throw new Error('Unable to determine internal brightness via Lunar');
  }

  async setExternalBrightness(indexOrName: number | string, percent: number): Promise<string> {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));

    if (typeof indexOrName === 'number') {
      const displays = await this.getLunarDisplaysJson();
      const externalDisplays = this.getExternalDisplays(displays);
      let entry = externalDisplays.find(displayEntry => displayEntry.id === indexOrName);

      if (!entry) {
        const idx = indexOrName - 1;

        if (idx >= 0 && idx < externalDisplays.length) {
          entry = externalDisplays[idx];
        }
      }
      if (!entry) {
        throw new Error(`Display not found for index ${String(indexOrName)}`);
      }
      await runCommand('lunar', ['displays', entry.serial, 'brightness', String(clamped)]);
      return entry.serial;
    }

    await runCommand('lunar', ['displays', indexOrName, 'brightness', String(clamped)]);
    return indexOrName;
  }

  async setExternalContrast(indexOrName: number | string, percent: number): Promise<string> {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));

    if (typeof indexOrName === 'number') {
      const displays = await this.getLunarDisplaysJson();
      const externalDisplays = this.getExternalDisplays(displays);
      let entry = externalDisplays.find(displayEntry => displayEntry.id === indexOrName);

      if (!entry) {
        const idx = indexOrName - 1;

        if (idx >= 0 && idx < externalDisplays.length) {
          entry = externalDisplays[idx];
        }
      }
      if (!entry) {
        throw new Error(`Display not found for index ${String(indexOrName)}`);
      }
      await runCommand('lunar', ['displays', entry.serial, 'contrast', String(clamped)]);
      return entry.serial;
    }

    await runCommand('lunar', ['displays', indexOrName, 'contrast', String(clamped)]);
    return indexOrName;
  }

  async setBrightnessFor(selector: string, percent: number): Promise<void> {
    const selectorLower = selector.toLowerCase();

    if (selectorLower === 'internal' || selectorLower === 'builtin' || selectorLower === 'main') {
      await this.setInternalBrightness(percent);
      return;
    }
    if (selectorLower.startsWith('external:')) {
      const raw = selector.split(':')[1];
      const idx = Number(raw);

      if (!Number.isNaN(idx)) {
        await this.setExternalBrightness(idx, percent);
        return;
      }
      await this.setExternalBrightness(raw, percent);
      return;
    }
    if (/^\d+$/.test(selectorLower)) {
      await this.setExternalBrightness(Number(selectorLower), percent);
      return;
    }
    await this.setExternalBrightness(selector, percent);
  }

  async setContrastFor(selector: string, percent: number): Promise<void> {
    const selectorLower = selector.toLowerCase();

    if (selectorLower === 'internal' || selectorLower === 'builtin' || selectorLower === 'main') {
      await this.setInternalContrast(percent);
      return;
    }
    if (selectorLower.startsWith('external:')) {
      const raw = selector.split(':')[1];
      const idx = Number(raw);

      if (!Number.isNaN(idx)) {
        await this.setExternalContrast(idx, percent);
        return;
      }
      await this.setExternalContrast(raw, percent);
      return;
    }
    if (/^\d+$/.test(selectorLower)) {
      await this.setExternalContrast(Number(selectorLower), percent);
      return;
    }
    await this.setExternalContrast(selector, percent);
  }
}

export default DisplayController;
