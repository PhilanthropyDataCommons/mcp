# mcp

An MCP server for the Philanthropy Data Commons

This server lets AI clients that speak the [Model Context Protocol] (MCP), such
as Claude, work with the [PDC service] on behalf of a user. It is an adapter: every request
it makes to the PDC API is made as that user, and the PDC service decides what
the user may see and change.

[Model Context Protocol]: https://modelcontextprotocol.io
[PDC service]: https://github.com/PhilanthropyDataCommons/service

## Documentation

| If you want to…                            | Read                                       |
| ------------------------------------------ | ------------------------------------------ |
| Understand the approach and its principles | [Architecture](docs/ARCHITECTURE.md)       |
| Expose a new PDC capability                | [Adding a module](docs/ADDING_A_MODULE.md) |

## Development

```sh
npm ci
cp .env.example .env   # then point PDC_API_BASE_URL at a PDC service
npm start              # serves MCP at http://127.0.0.1:3002/mcp
```

Run `npm test` and `npm run lint` before opening a pull request.

Every variable is required. The server refuses to start if any is missing or
invalid, and names each variable at fault.

| Variable            | Purpose                                        | Example (`.env.example`)    |
| ------------------- | ---------------------------------------------- | --------------------------- |
| `PDC_API_BASE_URL`  | Base URL of the PDC service API                | `http://localhost:3001`     |
| `HOST`, `PORT`      | Where this server listens                      | `127.0.0.1`, `3002`         |
| `ALLOWED_HOSTNAMES` | Comma-separated hostnames accepted in requests | `localhost,127.0.0.1,[::1]` |
| `LOG_LEVEL`         | Minimum level for structured (JSON) logs       | `info`                      |
