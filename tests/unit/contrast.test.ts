import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/global.css', 'utf8');

function token(name: string): string {
  const value = css.match(new RegExp(`--${name}: (#[0-9a-f]{6})\\b`, 'i'));
  if (!value) throw new Error(`Missing color token --${name}`);
  return value[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((index) => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe('SRS-022 solid color contrast (WCAG 2.2 AA)', () => {
  it.each([
    ['hero-ink', 'hero-bg'],
    ['hero-muted', 'hero-bg'],
    ['hero-muted', 'hero-panel'],
    ['text', 'card'],
    ['muted', 'card'],
    ['text', 'bg'],
    ['muted', 'bg'],
    ['link', 'bg'],
    ['btn-text', 'btn'],
  ])('--%s on --%s clears 4.5:1', (foreground, background) => {
    const values = [luminance(token(foreground)), luminance(token(background))];
    expect((Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
