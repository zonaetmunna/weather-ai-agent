# How to run

## Requirements

- Node.js 20 or later
- pnpm (or npm)
- Internet access to `*.open-meteo.com`

## Setup

```sh
pnpm install
pnpm build          # compiles src/ to dist/
```

## Commands

| Command                                 | What it does                                            |
| --------------------------------------- | ------------------------------------------------------- |
| `pnpm start`                            | Runs over stdio. A client normally starts this for you. |
| `pnpm start:http`                       | Streamable HTTP on http://127.0.0.1:3000/mcp            |
| `node dist/index.js --http --port 4000` | HTTP on another port                                    |
| `pnpm inspect`                          | Opens the MCP Inspector against the stdio server        |
| `pnpm watch`                            | Recompiles on change                                    |

To test HTTP mode in the Inspector, start `pnpm start:http`, run `npx @modelcontextprotocol/inspector`, choose "Streamable HTTP" and enter `http://127.0.0.1:3000/mcp`.

## Environment variables

None are required. These only matter for HTTP mode (see `.env.example`):

| Var             | Default | Purpose                               |
| --------------- | ------- | ------------------------------------- |
| `MCP_TRANSPORT` | stdio   | Set to `http` to behave like `--http` |
| `PORT`          | 3000    | HTTP port when `--port` is not given  |

## If something doesn't work

- **Client says the server failed to start or shows no tools.** Run `pnpm build` first; clients run `dist/index.js`, not the TypeScript source. Use an absolute path in the client config.
- **"Cannot use import statement outside a module" or similar.** Use Node.js 20 or later (`node -v`). The SDK ships ES modules only.
- **Tools work in the Inspector but not in Claude Desktop.** Restart Claude Desktop after editing its config, and check its MCP log for the stderr output of this server.
- **Garbled output or "invalid JSON" in stdio mode.** Something wrote to stdout. Only `console.error` is safe in stdio mode.
- **Port already in use.** Pass another one: `node dist/index.js --http --port 3001`.
- **HTTP requests get 403.** The server only accepts `localhost`/`127.0.0.1` hosts and origins. Connect to `http://127.0.0.1:<port>/mcp`, not the machine's LAN IP.
- **"No location found".** Try `search_location` with a simpler name, without country codes or postal codes.
- **"open-meteo request failed".** Open-Meteo is down or rate limited (the free tier allows about 10,000 calls a day). Wait and retry.
