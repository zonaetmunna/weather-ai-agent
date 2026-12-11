import { createServer as createHttpServer } from 'node:http';
import { localhostHostValidation, localhostOriginValidation, toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { createServer } from './server.js';

// Stateless Streamable HTTP: the handler builds a fresh McpServer for every request.
export function serveHttp(port: number) {
	const handler = createMcpHandler(createServer);
	const nodeHandler = toNodeHandler(handler);
	const validateHost = localhostHostValidation();
	const validateOrigin = localhostOriginValidation();

	const httpServer = createHttpServer((req, res) => {
		if (!validateHost(req, res) || !validateOrigin(req, res)) return;

		if (req.url?.split('?')[0] !== '/mcp') {
			res.writeHead(404).end('not found');
			return;
		}
		void nodeHandler(req, res);
	});

	httpServer.listen(port, '127.0.0.1', () => {
		console.error(`weather mcp server listening on http://127.0.0.1:${port}/mcp`);
	});

	process.on('SIGINT', async () => {
		await handler.close();
		httpServer.close();
		process.exit(0);
	});
}
