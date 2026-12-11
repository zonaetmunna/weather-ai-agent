# Features

| Feature                                                         | Status  | Where                                                    |
| --------------------------------------------------------------- | ------- | -------------------------------------------------------- |
| `search_location` tool (geocoding)                              | done    | `src/server.ts`, `searchLocations` in `src/weather.ts`   |
| `get_current_weather` tool                                      | done    | `src/server.ts`, `getCurrentWeather` in `src/weather.ts` |
| `get_forecast` tool (1-7 days)                                  | done    | `src/server.ts`, `getForecast` in `src/weather.ts`       |
| `get_air_quality` tool                                          | done    | `src/server.ts`, `getAirQuality` in `src/weather.ts`     |
| Metric and imperial units                                       | done    | `unitParams` in `src/weather.ts`, `src/format.ts`        |
| `plan_my_day` prompt                                            | done    | `src/server.ts`                                          |
| stdio transport                                                 | done    | `src/index.ts`                                           |
| Streamable HTTP transport (`--http`)                            | done    | `src/http.ts`                                            |
| Host and Origin checks in HTTP mode                             | done    | `src/http.ts`                                            |
| `npx` runnable bin                                              | done    | `bin` in `package.json`                                  |
| Hourly forecast tool                                            | planned | new tool in `src/server.ts`                              |
| Weather alerts                                                  | planned | new data source, Open-Meteo has none                     |
| Structured output (`outputSchema` + `structuredContent`)        | planned | `src/server.ts`                                          |
| Short in-memory cache for geocoding results                     | planned | `src/weather.ts`                                         |
| Bearer token auth for HTTP mode                                 | planned | `src/http.ts`                                            |
| Deploy HTTP mode to a web-standard runtime (Cloudflare Workers) | planned | new entry next to `src/http.ts`                          |
