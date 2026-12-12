export const CSP: string;
export const SECURITY_HEADERS: Record<string, string>;
export const HTML_CACHE: string;
export const ASSET_CACHE: string;
export const ASSETS_DIR: string;
export function buildAssetPaths(): string[];
export function renderHeaders(assetPaths: string[]): string;
export const HEADER_CSP: string;
