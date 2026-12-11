# Architecture

A small Node.js process that speaks the Model Context Protocol. An MCP client (Claude Desktop, Claude Code, Cursor, the Inspector) starts it or connects to it, lists its tools, and calls them. Each tool looks up a place with Open-Meteo geocoding, fetches data from Open-Meteo, and returns plain text the model can read.

## Folder map

```
src/
  index.ts           entry point: reads --http / --port, picks stdio or HTTP
  http.ts            Streamable HTTP server on 127.0.0.1, /mcp only
  server.ts          createServer(): registers the four tools and the plan_my_day prompt
  weather.ts         Open-Meteo client: geocoding, forecast and air quality requests
  format.ts          turns weather data into short text for the model
  weather-codes.ts   WMO weather code to description
  types.ts           Location, CurrentWeather, DailyForecast, AirQuality, Units
test/
  server.test.ts       every tool through an in-memory MCP client, Open-Meteo mocked
  validation.test.ts   bad arguments are rejected before any HTTP request
  weather-codes.test.ts
  open-meteo-mock.ts   canned Open-Meteo responses by host
```

Layers, top to bottom: transport (`index.ts`, `http.ts`) -> MCP tools (`server.ts`) -> data (`weather.ts`) and presentation (`format.ts`). Each layer only calls the one below it.

## Flow of a tool call

```mermaid
sequenceDiagram
    participant Client as MCP client
    participant Transport as stdio or HTTP
    participant Server as server.ts
    participant Weather as weather.ts
    participant OM as Open-Meteo

    Client->>Transport: tools/call get_forecast { location, days }
    Transport->>Server: validated args (zod)
    Server->>Weather: findLocation("Lisbon")
    Weather->>OM: GET geocoding-api /v1/search
    OM-->>Weather: lat, lon, country
    Server->>Weather: getForecast(place, days, units)
    Weather->>OM: GET api /v1/forecast?daily=...
    OM-->>Weather: daily arrays
    Server->>Server: formatForecast()
    Server-->>Client: { content: [{ type: "text", ... }] }
```

1. The SDK validates the arguments against the zod schema before the handler runs. Bad input comes back to the model as a tool error with the reason.
2. The handler resolves the place name to coordinates (`findLocation` takes the best geocoding match).
3. It fetches data in the requested units and maps Open-Meteo's response into the types in `types.ts`.
4. `format.ts` renders text. If anything throws (no match, Open-Meteo down), the SDK returns it as a tool error, so the model can retry or tell the user.

## Design decisions

- **MCP instead of a custom chatbot.** The old version ran its own LangChain agent and OpenAI key behind Express. As an MCP server, the user's assistant does the reasoning and this project only supplies data, so there is no LLM cost or key here and it works in any MCP client.
- **Open-Meteo.** Free, no API key, covers current weather, 7+ day forecasts, air quality and geocoding with one consistent API.
- **Tools take place names, not coordinates.** Models are better at names. `search_location` exists for ambiguous names ("Springfield"); the other tools take the top match and print the resolved place so the model can notice a wrong guess.
- **Text results.** Short, labelled lines are what models read best, and every client renders them.
- **Stdio by default, HTTP behind a flag.** Desktop clients launch servers over stdio. HTTP mode is stateless (`createMcpHandler` builds a server per request), binds to 127.0.0.1, and checks Host and Origin to block DNS rebinding.
- **SDK v2.** It is the current major of the official TypeScript SDK: `McpServer.registerTool` with zod schemas, `serveStdio`, and `createMcpHandler` replace the v1 transport wiring.
