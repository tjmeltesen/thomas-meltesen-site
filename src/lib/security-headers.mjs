// Single source for the CSP (SRS-025) and the Cloudflare _headers file (SRS-029, ADR-006).
// Base.astro uses CSP for its <meta> tag; scripts/write-headers.mjs writes dist/_headers from it,
// so the header and meta CSP cannot drift.
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
export const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:",
  "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join('; ');

// Header-only: frame-ancestors is ignored in <meta> CSP, so it lives only in the HTTP header.
export const HEADER_CSP = `${CSP}; frame-ancestors 'none'`;

export const SECURITY_HEADERS = {
  'Content-Security-Policy': HEADER_CSP,
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=(), magnetometer=(), gyroscope=(), accelerometer=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};
export const HTML_CACHE = 'public, max-age=0, must-revalidate';
export const ASSET_CACHE = 'public, max-age=31536000, immutable';
// The old /_assets/* rule could leave immutable 404s cached at those URLs.
export const ASSETS_DIR = '_assets-v2';

export function buildAssetPaths() {
  return readdirSync(`dist/${ASSETS_DIR}`, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `/${relative('dist', join(entry.parentPath, entry.name)).replaceAll('\\', '/')}`)
    .sort();
}

export function renderHeaders(assetPaths) {
  // Workers accepts 100 rules, including the shared rule below.
  if (assetPaths.length > 99) throw new Error('Too many build assets for exact Cloudflare cache rules');
  // Only files in this build receive immutable caching. Missing URLs match the shared rule.
  const lines = ['/*', ...Object.entries(SECURITY_HEADERS).map(([k, v]) => `  ${k}: ${v}`), `  Cache-Control: ${HTML_CACHE}`,
    ...assetPaths.flatMap((path) => ['', path, '  ! Cache-Control', `  Cache-Control: ${ASSET_CACHE}`]), ''];
  return lines.join('\n');
}
