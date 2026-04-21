# dayglass

macOS display brightness controller (CLI)

This repository provides a small TypeScript CLI to control display brightness on macOS using the
Lunar CLI.

Requirements

This CLI requires the Lunar app/CLI. Ensure `lunar` is installed and on your PATH. Visit
https://lunar.fyi for installation instructions.

Install Node dependencies

```bash
npm install
```

Usage

```bash
npm run cli -- <command> [options]
```

Commands

- `set-internal <percent>` — set the internal display brightness to 0–100
- `set-external <index> <percent>` — set external display (1-based index) brightness to 0–100
- `set-internal-contrast <percent>` — set the internal display contrast to 0–100
- `set-external-contrast <index> <percent>` — set external display contrast to 0–100
- `apply-preset <name>` — apply a named preset from the presets YAML file
- `save-preset <name>` — save the current display state as a preset
- `list` — show brightness and contrast for all detected displays

Options

- `--dry-run` — preview actions without changing hardware
- `-c, --config <file>` — specify a presets YAML file for `apply-preset`

Presets

Presets are stored as YAML mapping of preset name → selector → brightness. Default location:

- macOS: `~/Library/Application Support/dayglass/presets.yml`

Example `presets.yml`

```yaml
evening:
  internal:
    brightness: 30
    contrast: 50
  'external:1':
    brightness: 50
    contrast: 40
```

Notes and caveats

- Lunar handles different control backends (CoreDisplay, DDC, Network). DDC/CI support still varies
  by monitor and cable; some displays may not respond.
- The `apply-preset` command expects selectors like `internal`, `external:1`, or numeric indices
  (e.g., `1`).

Development

- CLI source: [src/cli.ts](src/cli.ts)
- Key libs: [src/lib/display.ts](src/lib/display.ts), [src/lib/presets.ts](src/lib/presets.ts)

Run tests

```bash
npm test
```
