export type Units = 'metric' | 'imperial';

export type Location = {
	name: string;
	country: string;
	region?: string;
	latitude: number;
	longitude: number;
	timezone: string;
};

export type CurrentWeather = {
	time: string;
	temperature: number;
	feelsLike: number;
	humidity: number;
	precipitation: number;
	windSpeed: number;
	windDirection: number;
	weatherCode: number;
	isDay: boolean;
};

export type DailyForecast = {
	date: string;
	weatherCode: number;
	tempMax: number;
	tempMin: number;
	precipitationSum: number;
	precipitationChance: number | null;
	windSpeedMax: number;
	uvIndexMax: number | null;
	sunrise: string;
	sunset: string;
};

export type AirQuality = {
	time: string;
	europeanAqi: number | null;
	usAqi: number | null;
	pm2_5: number | null;
	pm10: number | null;
	ozone: number | null;
	nitrogenDioxide: number | null;
};
