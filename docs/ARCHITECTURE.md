# Architecture

How the PDC MCP server is designed and why. Read this before making changes
that cut across modules.

## Principles

1. **The service is the authority; the MCP server is an adapter.** Permissions,
   validation and data-sharing rules are enforced by the PDC service. This
   server never grants anything the user's own API access would not. Any rule
   that matters for data safety lives in the service, not in a tool
   description or skill.
2. **Model-facing, not endpoint-facing.** Tools are shaped around what a model
   needs to do a task well (small, well described, concise output), not a 1:1
   mirror of the OpenAPI spec. Start close to the API and compose only where it
   clearly saves calls or context.
3. **Read first, writes behind a confirm step.** Every write follows prepare →
   confirm → commit, with a human able to see and refuse it.
4. **Stateless.** No in-memory sessions. Multi-step flows use opaque,
   server-minted handles bound to the caller.
5. **One knowledge source.** Skills and reference docs live in the PDC service
   (served at `/.well-known/agent-skills`) and are surfaced, not copied, by
   this server.
6. **Extend by module.** New service capabilities arrive as new domain modules
   with a fixed shape, so growth does not require restructuring. See
   [Adding a module](ADDING_A_MODULE.md).

## How a request is handled

The server speaks Streamable HTTP at `/mcp` and keeps no sessions. Each
request gets a fresh MCP server from one factory, which serves both
2026-07-28 and 2025-era clients. Requests for a host or origin the server
does not answer for are rejected.

Each request's server registers the tools, resources and prompts of every
module. See [Adding a module](ADDING_A_MODULE.md).

Tools reach PDC only through its public HTTP API, never its database. Every
API call carries the request's correlation ID as `X-Request-Id`.

## Observability

- The server writes structured JSON logs, one line per HTTP request with its
  method, path, status and duration.
- Each request has a correlation ID. The server reuses the caller's
  `X-Request-Id` header when it is safe to, otherwise it generates one. It
  echoes the ID in the response and includes it in every log line for the
  request.
- Each tool call logs the tool's name, outcome and duration.

## Responsibilities

The PDC service decides:

- **Access to records.** Whether a user may read or change a record.
- **Data validation.** This server may check input to give better errors, but
  the service's validation is authoritative.
- **Consent and data use agreements.** A check here may warn about them, but
  anything that blocks a write must be backed by a matching rule in the
  service.

This server is responsible for:

- **Acting only as the user.** It holds no credentials of its own that reach
  PDC data.
- **Human confirmation.** A person sees and approves every write before it is
  made.
- **What reaches a model.** It never returns base fields classified
  `forbidden`, and it tags `restricted` values so skills and clients can
  handle them.

Tool descriptions and skills guide a model; they are not a security boundary.
Nothing that matters for data safety relies on a model following
instructions.
