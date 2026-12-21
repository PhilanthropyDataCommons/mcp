import { healthModule } from './health/index.ts';
import type { PdcModule } from './types.ts';

const modules: readonly PdcModule[] = [healthModule];

export { modules };
