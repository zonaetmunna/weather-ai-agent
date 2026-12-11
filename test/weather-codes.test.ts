import { describe, expect, it } from 'vitest';
import { describeWeatherCode } from '../src/weather-codes.js';

describe('describeWeatherCode', () => {
	it.each([
		[0, 'Clear sky'],
		[3, 'Overcast'],
		[45, 'Fog'],
		[61, 'Slight rain'],
		[75, 'Heavy snowfall'],
		[82, 'Violent rain showers'],
		[99, 'Thunderstorm with heavy hail'],
	])('maps WMO code %i to "%s"', (code, description) => {
		expect(describeWeatherCode(code)).toBe(description);
	});

	it('names unknown codes instead of failing', () => {
		expect(describeWeatherCode(4)).toBe('Unknown (code 4)');
		expect(describeWeatherCode(-1)).toBe('Unknown (code -1)');
	});
});
