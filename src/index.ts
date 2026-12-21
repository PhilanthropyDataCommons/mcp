import { loadConfig } from './config.ts';
import { createLogger } from './logger.ts';
import { createHttpServer } from './server.ts';

const config = loadConfig();
const logger = createLogger(config.logLevel);

createHttpServer({ config, logger }).listen(config.port, config.host, () => {
	logger.info(
		{ host: config.host, port: config.port },
		'PDC MCP server listening',
	);
});
