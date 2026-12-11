import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createServer } from '../src/server.js';

let client: Client;
const fetchMock = vi.fn();

beforeAll(async () => {
	vi.stubGlobal('fetch', fetchMock);
	const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
	await createServer().connect(serverTransport);
	client = new Client({ name: 'test-client', version: '1.0.0' });
	await client.connect(clientTransport);
});

afterAll(async () => {
	await client.close();
	vi.unstubAllGlobals();
});

// Bad arguments must be rejected by the schema before any request reaches Open-Meteo.
describe('tool input validation', () => {
	it.each([
		['search_location', {}],
		['search_location', { query: '' }],
		['search_location', { query: 'Paris', count: 0 }],
		['search_location', { query: 'Paris', count: 11 }],
		['search_location', { query: 'Paris', count: 2.5 }],
		['get_current_weather', { location: '' }],
		['get_current_weather', { location: 'Paris', units: 'kelvin' }],
		['get_forecast', { location: 'Paris', days: 0 }],
		['get_forecast', { location: 'Paris', days: 8 }],
		['get_forecast', { location: 'Paris', days: '3' }],
		['get_air_quality', { location: 42 }],
	])('%s rejects %j', async (name, args) => {
		const result = await client.callTool({ name, arguments: args });
		const [content] = result.content as { type: string; text: string }[];

		expect(result.isError).toBe(true);
		expect(content?.text).toContain(`Invalid arguments for tool ${name}`);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
