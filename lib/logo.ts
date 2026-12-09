/**
 * Logo mark (Dec 2026): blue rounded tile, white bag handle, white "BB".
 * Single source for the header/footer mark (components/site-chrome.tsx), app/apple-icon.tsx and app/icon.svg.
 * "BB" is drawn as a path (no font dependency) and placed with LOGO_BB_TRANSFORM.
 */
export const LOGO_BB_PATH = 'M9.5 22h5.6c2.6 0 3.8 1.5 3.8 3.2 0 1.3-.7 2.2-1.8 2.6 1.4.4 2.4 1.5 2.4 3 0 2.1-1.5 3.2-4.1 3.2H9.5Zm3 2.3v2.5h2.2c.9 0 1.4-.6 1.4-1.3 0-.7-.4-1.2-1.4-1.2Zm0 4.7v2.7h2.5c1.1 0 1.6-.5 1.6-1.3 0-.8-.5-1.4-1.6-1.4Zm8-7h5.6c2.6 0 3.8 1.5 3.8 3.2 0 1.3-.7 2.2-1.8 2.6 1.4.4 2.4 1.5 2.4 3 0 2.1-1.5 3.2-4.1 3.2h-5.9Zm3 2.3v2.5h2.2c.9 0 1.4-.6 1.4-1.3 0-.7-.4-1.2-1.4-1.2Zm0 4.7v2.7h2.5c1.1 0 1.6-.5 1.6-1.3 0-.8-.5-1.4-1.6-1.4Z';
export const LOGO_HANDLE_PATH = 'M14 15.5V12a6 6 0 0 1 12 0v3.5';
/** Rounded tile behind the mark (40x40, radius 9). */
export const LOGO_TILE_PATH = 'M9 0h22a9 9 0 0 1 9 9v22a9 9 0 0 1-9 9H9a9 9 0 0 1-9-9V9a9 9 0 0 1 9-9Z';
export const LOGO_BB_TRANSFORM = 'translate(0.6 -3.2)';
export const LOGO_BLUE = '#1559D6';
