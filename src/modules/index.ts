import { healthModule } from './health/index.ts';
import { referenceModule } from './reference/index.ts';
import type { PdcModule } from './types.ts';

const modules: readonly PdcModule[] = [healthModule, referenceModule];

export { modules };
