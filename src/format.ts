import type { AirQuality, CurrentWeather, DailyForecast, Location, Units } from './types.js';
import { describeWeatherCode } from './weather-codes.js';

const unitLabels = {
	metric: { temperature: '°C', windSpeed: 'km/h', precipitation: 'mm' },
	imperial: { temperature: '°F', windSpeed: 'mph', precipitation: 'in' },
} as const;

const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function toCompass(degrees: number): string {
	return compass[Math.round(degrees / 45) % 8] ?? 'N';
}

export function formatLocation(location: Location): string {
	return [location.name, location.region, location.country].filter(Boolean).join(', ');
}

export function formatLocationList(locations: Location[]): string {
	return locations
		.map(
			(location, i) =>
				`${i + 1}. ${formatLocation(location)} (lat ${location.latitude}, lon ${location.longitude}, ${location.timezone})`,
		)
		.join('\n');
}

export function formatCurrentWeather(location: Location, weather: CurrentWeather, units: Units): string {
	const u = unitLabels[units];
	return [
		`Current weather in ${formatLocation(location)} (local time ${weather.time})`,
		`${describeWeatherCode(weather.weatherCode)}, ${weather.isDay ? 'daytime' : 'night'}`,
		`Temperature: ${weather.temperature}${u.temperature} (feels like ${weather.feelsLike}${u.temperature})`,
		`Humidity: ${weather.humidity}%`,
		`Precipitation: ${weather.precipitation} ${u.precipitation}`,
		`Wind: ${weather.windSpeed} ${u.windSpeed} from ${toCompass(weather.windDirection)}`,
	].join('\n');
}

function formatDay(day: DailyForecast, units: Units): string {
	const u = unitLabels[units];
	const rainChance = day.precipitationChance === null ? '' : `, ${day.precipitationChance}% chance of rain`;
	const uv = day.uvIndexMax === null ? '' : `, UV ${day.uvIndexMax}`;
	return [
		`${day.date}: ${describeWeatherCode(day.weatherCode)}`,
		`  ${day.tempMin}${u.temperature} to ${day.tempMax}${u.temperature}`,
		`  ${day.precipitationSum} ${u.precipitation} precipitation${rainChance}`,
		`  wind up to ${day.windSpeedMax} ${u.windSpeed}${uv}`,
		`  sunrise ${day.sunrise.slice(11)}, sunset ${day.sunset.slice(11)}`,
	].join('\n');
}

export function formatForecast(location: Location, days: DailyForecast[], units: Units): string {
	const header = `${days.length}-day forecast for ${formatLocation(location)}`;
	return [header, ...days.map((day) => formatDay(day, units))].join('\n\n');
}

// European AQI bands from the European Environment Agency.
function describeEuropeanAqi(aqi: number): string {
	if (aqi <= 20) return 'good';
	if (aqi <= 40) return 'fair';
	if (aqi <= 60) return 'moderate';
	if (aqi <= 80) return 'poor';
	if (aqi <= 100) return 'very poor';
	return 'extremely poor';
}

export function formatAirQuality(location: Location, air: AirQuality): string {
	const value = (n: number | null, unit = 'µg/m³') => (n === null ? 'n/a' : `${n} ${unit}`);
	const european =
		air.europeanAqi === null ? 'n/a' : `${air.europeanAqi} (${describeEuropeanAqi(air.europeanAqi)})`;

	return [
		`Air quality in ${formatLocation(location)} (local time ${air.time})`,
		`European AQI: ${european}`,
		`US AQI: ${air.usAqi ?? 'n/a'}`,
		`PM2.5: ${value(air.pm2_5)}`,
		`PM10: ${value(air.pm10)}`,
		`Ozone: ${value(air.ozone)}`,
		`Nitrogen dioxide: ${value(air.nitrogenDioxide)}`,
	].join('\n');
}
