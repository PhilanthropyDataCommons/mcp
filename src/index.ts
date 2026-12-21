import { createHttpServer } from './server.ts';

const HOST = '127.0.0.1';
const PORT = 3002;

createHttpServer().listen(PORT, HOST);
