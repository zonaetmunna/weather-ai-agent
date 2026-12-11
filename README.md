# weather-ai-agent

An MCP server that gives AI assistants (Claude Desktop, Claude Code, Cursor) live weather, forecasts, air quality and place search, using the free Open-Meteo APIs. No API key needed.

**Stack:** TypeScript, Node.js 20+, MCP TypeScript SDK v2 (`@modelcontextprotocol/server`, `@modelcontextprotocol/node`), zod, Open-Meteo.

## Tools

| Tool                  | Input                             | Returns                                                            |
| --------------------- | --------------------------------- | ------------------------------------------------------------------ |
| `search_location`     | `query`, `count` (1-10)           | Matching places with coordinates, region, country, timezone        |
| `get_current_weather` | `location`, `units`               | Conditions, temperature, feels like, humidity, precipitation, wind |
| `get_forecast`        | `location`, `days` (1-7), `units` | Daily highs and lows, rain chance, wind, UV, sunrise and sunset    |
| `get_air_quality`     | `location`                        | European and US AQI, PM2.5, PM10, ozone, nitrogen dioxide          |

`units` is `metric` (default) or `imperial`. There is also one prompt, `plan_my_day` (`location`, optional `plans`), that asks the model to plan a day around the weather.

## Run

```sh
pnpm install
pnpm build
pnpm test                          # mocked, no network
node dist/index.js                 # stdio (default)
node dist/index.js --http --port 3000   # Streamable HTTP on http://127.0.0.1:3000/mcp
```

## Connect a client

Claude Code:

```sh
claude mcp add weather -- node /absolute/path/to/weather-ai-agent/dist/index.js
```

Claude Desktop (`claude_desktop_config.json`) and Cursor (`~/.cursor/mcp.json` or `.cursor/mcp.json`) use the same shape:

```json
{
  "mcpServers": {
    "weather": {
      "command": "node",
      "args": ["/absolute/path/to/weather-ai-agent/dist/index.js"]
    }
  }
}
```

Once the package is published, `"command": "npx", "args": ["-y", "weather-ai-agent"]` works too.

## Test with the MCP Inspector

```sh
npx @modelcontextprotocol/inspector node dist/index.js
```

## Docs

- [Architecture](docs/architecture.md)
- [Features](docs/features.md)
- [How to run](docs/how-to-run.md)

## Versions

| Version | Stack                                                                |
| ------- | -------------------------------------------------------------------- |
| v1      | Express chatbot with LangChain, LangGraph, OpenAI and OpenWeatherMap |
| v2      | MCP server (stdio and HTTP) with Open-Meteo, no API keys             |

v1 was never in git, so it has no tag. `main` holds the code as it was when the repo was created; `v2` has the tested version.
