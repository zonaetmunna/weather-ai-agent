import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createServer } from '../src/server.js';
import { mockOpenMeteo, requestedUrls } from './open-meteo-mock.js';

let client: Client;

beforeEach(async () => {
	const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
	await createServer().connect(serverTransport);
	client = new Client({ name: 'test-client', version: '1.0.0' });
	await client.connect(clientTransport);
});

afterEach(async () => {
	await client.close();
	vi.unstubAllGlobals();
});

function textOf(result: Awaited<ReturnType<Client['callTool']>>): string {
	const [first] = result.content as { type: string; text: string }[];
	return first?.text ?? '';
}

describe('tools over MCP', () => {
	it('lists the four tools and the prompt', async () => {
		const { tools } = await client.listTools();
		expect(tools.map((tool) => tool.name).sort()).toEqual([
			'get_air_quality',
			'get_current_weather',
			'get_forecast',
			'search_location',
		]);
		const { prompts } = await client.listPrompts();
		expect(prompts.map((prompt) => prompt.name)).toEqual(['plan_my_day']);
	});

	it('search_location returns matches with coordinates', async () => {
		const fetchMock = mockOpenMeteo();
		const result = await client.callTool({ name: 'search_location', arguments: { query: 'Lisbon', count: 3 } });

		expect(result.isError).toBeFalsy();
		expect(textOf(result)).toBe('1. Lisbon, Lisbon, Portugal (lat 38.72, lon -9.13, Europe/Lisbon)');
		expect(requestedUrls(fetchMock)[0]?.searchParams.get('count')).toBe('3');
	});

	it('search_location reports no matches as a tool error', async () => {
		mockOpenMeteo({ 'geocoding-api.open-meteo.com': {} });
		const result = await client.callTool({ name: 'search_location', arguments: { query: 'Nowhereville' } });

		expect(result.isError).toBe(true);
		expect(textOf(result)).toBe('No places found for "Nowhereville".');
	});

	it('get_current_weather resolves the place and formats the conditions', async () => {
		mockOpenMeteo();
		const result = await client.callTool({ name: 'get_current_weather', arguments: { location: 'Lisbon' } });

		expect(textOf(result)).toBe(
			[
				'Current weather in Lisbon, Lisbon, Portugal (local time 2026-12-11T09:00)',
				'Slight rain, daytime',
				'Temperature: 14.2°C (feels like 12.9°C)',
				'Humidity: 81%',
				'Precipitation: 0.4 mm',
				'Wind: 18.5 km/h from W',
			].join('\n'),
		);
	});

	it('get_forecast asks for the requested days in imperial units', async () => {
		const fetchMock = mockOpenMeteo();
		const result = await client.callTool({
			name: 'get_forecast',
			arguments: { location: 'Lisbon', days: 2, units: 'imperial' },
		});

		const forecastUrl = requestedUrls(fetchMock).find((url) => url.hostname === 'api.open-meteo.com');
		expect(forecastUrl?.searchParams.get('forecast_days')).toBe('2');
		expect(forecastUrl?.searchParams.get('temperature_unit')).toBe('fahrenheit');
		const text = textOf(result);
		expect(text).toContain('2-day forecast for Lisbon, Lisbon, Portugal');
		expect(text).toContain('2026-12-11: Slight rain\n  9.4°F to 15.1°F\n  3.2 in precipitation, 80% chance of rain');
		expect(text).toContain('2026-12-12: Overcast\n  10.2°F to 16°F\n  0 in precipitation\n  wind up to 12 mph\n');
	});

	it('get_air_quality labels the European AQI band and missing values', async () => {
		mockOpenMeteo();
		const result = await client.callTool({ name: 'get_air_quality', arguments: { location: 'Lisbon' } });

		const text = textOf(result);
		expect(text).toContain('European AQI: 27 (fair)');
		expect(text).toContain('US AQI: 35');
		expect(text).toContain('Nitrogen dioxide: n/a');
	});

	it('turns an unknown place into a tool error the model can act on', async () => {
		mockOpenMeteo({ 'geocoding-api.open-meteo.com': { results: [] } });
		const result = await client.callTool({ name: 'get_forecast', arguments: { location: 'Atlantis' } });

		expect(result.isError).toBe(true);
		expect(textOf(result)).toContain('No location found for "Atlantis"');
	});

	it('turns an Open-Meteo failure into a tool error', async () => {
		vi.stubGlobal('fetch', async () => Response.json({ reason: 'Daily API request limit exceeded' }, { status: 429 }));
		const result = await client.callTool({ name: 'get_current_weather', arguments: { location: 'Lisbon' } });

		expect(result.isError).toBe(true);
		expect(textOf(result)).toContain('open-meteo request failed (429): Daily API request limit exceeded');
	});
});
