import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_PORT } from '@chess/shared';

const here = path.dirname(fileURLToPath(import.meta.url));

// Default: server/{src,dist} -> naik 2 level = root monorepo.
// Di server produksi: /mnt/usb/projects/chess-online (di-set via systemd).
export const APP_ROOT = process.env.APP_ROOT ?? path.resolve(here, '..', '..');
export const CLIENT_DIST = path.join(APP_ROOT, 'client', 'dist');
export const DATA_DIR = path.join(APP_ROOT, 'data');
export const GAMES_FILE = path.join(DATA_DIR, 'games.jsonl');

export const PORT = Number(process.env.PORT ?? DEFAULT_PORT);
export const HOST = process.env.HOST ?? '127.0.0.1';
