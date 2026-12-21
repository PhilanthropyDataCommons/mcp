import { loadConfig } from './config.ts';
import { createHttpServer } from './server.ts';

const config = loadConfig();

createHttpServer({ config }).listen(config.port, config.host);
