import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ext = import.meta.url.endsWith('.ts') ? 'ts' : 'js';

export const ENTITIES_GLOB = join(here, '..', '**', `*.entity.${ext}`);
export const MIGRATIONS_GLOB = join(here, 'migrations', `*.${ext}`);
