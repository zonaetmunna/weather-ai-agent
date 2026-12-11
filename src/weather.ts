import type { AirQuality, CurrentWeather, DailyForecast, Location, Units } from './types.js';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

type GeocodingResult = {
	name: string;
	country?: string;
	admin1?: string;
	latitude: number;
	longitude: number;
	timezone?: string;
};

async function getJson<T>(baseUrl: string, params: Record<string, string | number>): Promise<T> {
	const url = new URL(baseUrl);
	for (const [key, value] of Object.entries(params)) {
		url.searchParams.set(key, String(value));
	}

	const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
	if (!res.ok) {
		const body = (await res.json().catch(() => null)) as { reason?: string } | null;
		throw new Error(`open-meteo request failed (${res.status}): ${body?.reason ?? res.statusText}`);
	}
	return (await res.json()) as T;
}

function unitParams(units: Units) {
	return units === 'imperial'
		? { temperature_unit: 'fahrenheit', wind_speed_unit: 'mph', precipitation_unit: 'inch' }
		: { temperature_unit: 'celsius', wind_speed_unit: 'kmh', precipitation_unit: 'mm' };
}

export async function searchLocations(query: string, count = 5): Promise<Location[]> {
	const data = await getJson<{ results?: GeocodingResult[] }>(GEOCODING_URL, {
		name: query,
		count,
		language: 'en',
		format: 'json',
	});

	return (data.results ?? []).map((result) => ({
		name: result.name,
		country: result.country ?? '',
		region: result.admin1,
		latitude: result.latitude,
		longitude: result.longitude,
		timezone: result.timezone ?? 'auto',
	}));
}

export async function findLocation(query: string): Promise<Location> {
	const [location] = await searchLocations(query, 1);
	if (!location) {
		throw new Error(`No location found for "${query}". Try search_location with a different spelling.`);
	}
	return location;
}

export async function getCurrentWeather(location: Location, units: Units): Promise<CurrentWeather> {
	const data = await getJson<{ current: Record<string, number | string> }>(FORECAST_URL, {
		latitude: location.latitude,
		longitude: location.longitude,
		timezone: 'auto',
		current:
			'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day',
		...unitParams(units),
	});

	const c = data.current;
	return {
		time: String(c.time),
		temperature: Number(c.temperature_2m),
		feelsLike: Number(c.apparent_temperature),
		humidity: Number(c.relative_humidity_2m),
		precipitation: Number(c.precipitation),
		windSpeed: Number(c.wind_speed_10m),
		windDirection: Number(c.wind_direction_10m),
		weatherCode: Number(c.weather_code),
		isDay: c.is_day === 1,
	};
}

type DailyResponse = {
	daily: {
		time: string[];
		weather_code: number[];
		temperature_2m_max: number[];
		temperature_2m_min: number[];
		precipitation_sum: number[];
		precipitation_probability_max: (number | null)[];
		wind_speed_10m_max: number[];
		uv_index_max: (number | null)[];
		sunrise: string[];
		sunset: string[];
	};
};

export async function getForecast(location: Location, days: number, units: Units): Promise<DailyForecast[]> {
	const { daily } = await getJson<DailyResponse>(FORECAST_URL, {
		latitude: location.latitude,
		longitude: location.longitude,
		timezone: 'auto',
		forecast_days: days,
		daily:
			'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max,sunrise,sunset',
		...unitParams(units),
	});

	return daily.time.map((date, i) => ({
		date,
		weatherCode: daily.weather_code[i] ?? 0,
		tempMax: daily.temperature_2m_max[i] ?? 0,
		tempMin: daily.temperature_2m_min[i] ?? 0,
		precipitationSum: daily.precipitation_sum[i] ?? 0,
		precipitationChance: daily.precipitation_probability_max[i] ?? null,
		windSpeedMax: daily.wind_speed_10m_max[i] ?? 0,
		uvIndexMax: daily.uv_index_max[i] ?? null,
		sunrise: daily.sunrise[i] ?? '',
		sunset: daily.sunset[i] ?? '',
	}));
}

export async function getAirQuality(location: Location): Promise<AirQuality> {
	const data = await getJson<{ current: Record<string, number | string | null> }>(AIR_QUALITY_URL, {
		latitude: location.latitude,
		longitude: location.longitude,
		timezone: 'auto',
		current: 'european_aqi,us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide',
	});

	const c = data.current;
	const numberOrNull = (value: number | string | null | undefined) => (typeof value === 'number' ? value : null);
	return {
		time: String(c.time),
		europeanAqi: numberOrNull(c.european_aqi),
		usAqi: numberOrNull(c.us_aqi),
		pm2_5: numberOrNull(c.pm2_5),
		pm10: numberOrNull(c.pm10),
		ozone: numberOrNull(c.ozone),
		nitrogenDioxide: numberOrNull(c.nitrogen_dioxide),
	};
}
