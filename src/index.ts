#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { serveHttp } from './http.js';
import { createServer } from './server.js';

const { values } = parseArgs({
	options: {
		http: { type: 'boolean', default: false },
		port: { type: 'string' },
	},
});

const useHttp = values.http || process.env.MCP_TRANSPORT === 'http';
const port = Number(values.port ?? process.env.PORT ?? 3000);

if (useHttp) {
	serveHttp(port);
} else {
	// stdout carries the protocol in stdio mode, so all logging goes to stderr.
	void serveStdio(createServer);
	console.error('weather mcp server running on stdio');
}
