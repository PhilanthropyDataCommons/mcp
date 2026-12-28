import { pino } from 'pino';
import type { Logger } from 'pino';

const createLogger = (level: string): Logger => pino({ level });

export { createLogger };
export type { Logger };
