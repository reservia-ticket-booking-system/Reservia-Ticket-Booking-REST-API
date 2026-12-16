import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Paths are resolved from this file so they work both from src/ (ts-node,
// Vitest) and from dist/ (compiled JS in Docker). Only files with the
// running extension are matched, so dist/*.d.ts files are never loaded.
const here = dirname(fileURLToPath(import.meta.url));
const ext = import.meta.url.endsWith('.ts') ? 'ts' : 'js';

export const ENTITIES_GLOB = join(here, '..', '**', `*.entity.${ext}`);
export const MIGRATIONS_GLOB = join(here, 'migrations', `*.${ext}`);
