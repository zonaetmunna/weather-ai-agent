import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { formatAirQuality, formatCurrentWeather, formatForecast, formatLocationList } from './format.js';
import { findLocation, getAirQuality, getCurrentWeather, getForecast, searchLocations } from './weather.js';

const location = z.string().min(1).describe('City or place name, e.g. "Berlin" or "Austin, Texas"');
const units = z.enum(['metric', 'imperial']).default('metric').describe('metric (°C, km/h) or imperial (°F, mph)');

function text(value: string) {
	return { content: [{ type: 'text' as const, text: value }] };
}

export function createServer(): McpServer {
	const server = new McpServer({ name: 'weather-ai-agent', version: '2.0.0' });

	server.registerTool(
		'search_location',
		{
			title: 'Search location',
			description: 'Find places matching a name. Returns coordinates, region, country and timezone for each match.',
			inputSchema: z.object({
				query: z.string().min(1).describe('Place name to look up'),
				count: z.number().int().min(1).max(10).default(5).describe('How many matches to return'),
			}),
		},
		async ({ query, count }) => {
			const locations = await searchLocations(query, count);
			if (locations.length === 0) {
				return { ...text(`No places found for "${query}".`), isError: true };
			}
			return text(formatLocationList(locations));
		},
	);

	server.registerTool(
		'get_current_weather',
		{
			title: 'Current weather',
			description: 'Current conditions for a place: temperature, feels like, humidity, precipitation and wind.',
			inputSchema: z.object({ location, units }),
		},
		async ({ location, units }) => {
			const place = await findLocation(location);
			return text(formatCurrentWeather(place, await getCurrentWeather(place, units), units));
		},
	);

	server.registerTool(
		'get_forecast',
		{
			title: 'Daily forecast',
			description: 'Daily forecast for 1 to 7 days: highs, lows, rain chance, wind, UV, sunrise and sunset.',
			inputSchema: z.object({
				location,
				days: z.number().int().min(1).max(7).default(3).describe('Number of days, 1 to 7'),
				units,
			}),
		},
		async ({ location, days, units }) => {
			const place = await findLocation(location);
			return text(formatForecast(place, await getForecast(place, days, units), units));
		},
	);

	server.registerTool(
		'get_air_quality',
		{
			title: 'Air quality',
			description: 'Current air quality for a place: European and US AQI, PM2.5, PM10, ozone and nitrogen dioxide.',
			inputSchema: z.object({ location }),
		},
		async ({ location }) => {
			const place = await findLocation(location);
			return text(formatAirQuality(place, await getAirQuality(place)));
		},
	);

	server.registerPrompt(
		'plan_my_day',
		{
			title: 'Plan my day',
			description: 'Plan a day around the weather and air quality in a place.',
			argsSchema: z.object({
				location: z.string().describe('Where you will be'),
				plans: z.string().optional().describe('What you want to do, e.g. "run in the morning, picnic"'),
			}),
		},
		({ location, plans }) => ({
			messages: [
				{
					role: 'user' as const,
					content: {
						type: 'text' as const,
						text: [
							`Help me plan today in ${location}.`,
							plans ? `My plans: ${plans}.` : 'I have no fixed plans yet.',
							'Use get_current_weather, get_forecast with days=1 and get_air_quality first.',
							'Then suggest the best time slots for outdoor activities, what to wear, and anything to watch out for.',
						].join(' '),
					},
				},
			],
		}),
	);

	return server;
}
