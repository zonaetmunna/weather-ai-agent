import { vi } from 'vitest';

// Canned Open-Meteo responses, picked by host. Each call is recorded so tests can check the query.
const responses: Record<string, unknown> = {
	'geocoding-api.open-meteo.com': {
		results: [
			{
				name: 'Lisbon',
				country: 'Portugal',
				admin1: 'Lisbon',
				latitude: 38.72,
				longitude: -9.13,
				timezone: 'Europe/Lisbon',
			},
		],
	},
	'api.open-meteo.com': {
		current: {
			time: '2026-12-11T09:00',
			temperature_2m: 14.2,
			apparent_temperature: 12.9,
			relative_humidity_2m: 81,
			precipitation: 0.4,
			weather_code: 61,
			wind_speed_10m: 18.5,
			wind_direction_10m: 270,
			is_day: 1,
		},
		daily: {
			time: ['2026-12-11', '2026-12-12'],
			weather_code: [61, 3],
			temperature_2m_max: [15.1, 16],
			temperature_2m_min: [9.4, 10.2],
			precipitation_sum: [3.2, 0],
			precipitation_probability_max: [80, null],
			wind_speed_10m_max: [24.1, 12],
			uv_index_max: [1.9, null],
			sunrise: ['2026-12-11T07:43', '2026-12-12T07:44'],
			sunset: ['2026-12-11T17:15', '2026-12-12T17:15'],
		},
	},
	'air-quality-api.open-meteo.com': {
		current: {
			time: '2026-12-11T09:00',
			european_aqi: 27,
			us_aqi: 35,
			pm2_5: 6.1,
			pm10: 11.4,
			ozone: 52,
			nitrogen_dioxide: null,
		},
	},
};

export function mockOpenMeteo(overrides: Record<string, unknown> = {}) {
	const fetchMock = vi.fn(async (input: string | URL | Request) => {
		const url = new URL(input instanceof Request ? input.url : input);
		const body = { ...responses, ...overrides }[url.hostname];
		if (body === undefined) return new Response('not found', { status: 404 });
		return Response.json(body);
	});
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

export function requestedUrls(fetchMock: ReturnType<typeof mockOpenMeteo>): URL[] {
	return fetchMock.mock.calls.map(([input]) => new URL(input instanceof Request ? input.url : input));
}
