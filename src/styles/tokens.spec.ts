import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Guards src/styles/_tokens.scss against drifting from docs/design.md (the approved design).
const root = process.cwd();
const tokens = readFileSync(resolve(root, 'src/styles/_tokens.scss'), 'utf8');
const design = readFileSync(resolve(root, 'docs/design.md'), 'utf8');

const PALETTE: Record<string, string> = {
  '--night-blue': '#1d2a44',
  '--dusk-violet': '#4a3f6b',
  '--morning-pink': '#f3d1c8',
  '--snow': '#f4f6fb',
  '--candle-gold': '#ffc46b',
  '--berry-red': '#b8323a',
  '--pine-green': '#2f5d46',
  '--wood-warm': '#8a5a3b',
  '--prague-ochre': '#e3b55b',
  '--prague-salmon': '#e39a7f',
  '--prague-mint': '#a9cbb7',
  '--ink': '#2b2320',
};

/** Returns the declarations of the first block whose selector list contains `selector`. */
function block(selector: string): string {
  const escaped = selector.replace(/[[\]]/g, '\\$&');
  const match = new RegExp(`${escaped}[^{]*\\{([^}]*)\\}`).exec(tokens);
  if (!match) throw new Error(`No block for ${selector}`);
  return match[1];
}

describe('design tokens', () => {
  it('defines all 12 palette colours with the approved values', () => {
    for (const [name, hex] of Object.entries(PALETTE)) {
      expect(tokens).toContain(`${name}: ${hex};`);
    }
  });

  it('matches every palette row in docs/design.md', () => {
    const palette = design.slice(design.indexOf('### Palette'), design.indexOf('### Semantic'));
    const rows = [...palette.matchAll(/^\| `(--[a-z-]+)` +\| `(#[0-9a-f]{6})` +\|/gm)];
    expect(rows.length).toBe(12);
    for (const [, name, hex] of rows) {
      expect(tokens).toContain(`${name}: ${hex};`);
    }
  });

  it('defines a block for each time of day', () => {
    for (const time of ['rano', 'odpoledne', 'vecer', 'noc']) {
      expect(tokens).toContain(`[data-time='${time}']`);
    }
  });

  it('gives every time of day the four HUD tokens', () => {
    for (const time of ['rano', 'odpoledne', 'vecer', 'noc']) {
      const body = block(`[data-time='${time}']`);
      for (const name of ['--surface-glass', '--hud-text', '--hud-muted', '--hud-ring']) {
        expect(body, `${time} ${name}`).toContain(`${name}:`);
      }
    }
  });

  it('uses the vecer values as the default (no data-time)', () => {
    expect(tokens).toMatch(/:root,\s*\[data-time='vecer'\]\s*\{/);
    expect(block(`[data-time='vecer']`)).toContain('--surface-glass: rgba(29, 42, 68, 0.72);');
  });

  it('defines the tap target minimum and the spacing scale', () => {
    expect(tokens).toContain('--tap-min: 44px;');
    [4, 8, 12, 16, 24, 32, 48].forEach((px, i) => {
      expect(tokens).toContain(`--space-${i + 1}: ${px}px;`);
    });
  });

  it('overrides motion tokens under prefers-reduced-motion', () => {
    const reduced = /@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*)\}\s*$/.exec(tokens);
    expect(reduced).not.toBeNull();
    expect(reduced![1]).toContain('--t-glide: 150ms');
    expect(reduced![1]).toContain('--t-pulse:');
  });
});
