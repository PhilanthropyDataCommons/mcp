# Adding a module

How to expose a new PDC capability to MCP clients. Each PDC domain is a module
with the same shape, so adding a capability means adding or extending one
module rather than restructuring the server.

## Checklist

1. Confirm the PDC service supports the capability. If it does not, file a
   service issue first.
2. Choose the MCP primitive (below).
3. Pick the module it belongs in, or create one with the standard manifest
   and add it to `src/modules/index.ts`.
4. For reads, add `list`, `search` or `get` tools with output schemas and
   summary shaping.
5. For writes, add a `prepare` and `submit` pair, so a person confirms every
   change before it is made.
6. Gate it with `requiredScopes` and `requiresService`.
7. Add or update the related skill in the PDC service.
8. Add contract tests against a service instance.

## Choosing a primitive

| Need                                                    | Primitive                                            | Examples                                         |
| ------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------ |
| Model-initiated lookup or action with parameters        | **Tool**                                             | search changemakers, get profile, submit draft   |
| Stable reference content the client or user attaches    | **Resource** (and templates)                         | base field catalog, OpenAPI spec, form templates |
| User-chosen entry point into a workflow                 | **Prompt**                                           | "Map a spreadsheet to PDC", "Review my profile"  |
| How to do something well (vocabulary, procedure, rules) | **Skill** (hosted by the service)                    | field mapping method, contribution rules         |
| Long-running service work                               | Tool returning a task ID, plus a `get` task tool     | bulk upload                                      |
| Human confirmation of a write                           | Elicitation where supported, else a two-step confirm | submitting changes                               |

- **Resources** use a `pdc://` URI scheme, for example `pdc://base-fields`,
  `pdc://application-forms/{id}` and `pdc://api/openapi.json`.
- **Prompts** are thin entry points that name a skill and the tools it uses:
  one per workflow, not one per tool.
- **Skills** are written in the PDC service, not here. This server lists them
  as `pdc://skills/{name}` resources until clients support skills over MCP
  directly.

Do not make core behaviour depend on optional or experimental MCP extensions;
adopt them additively as clients support them.

## Where code goes

```
src/
  index.ts             # entry point
  config.ts            # environment variables
  server.ts            # HTTP server and per-request MCP server assembly
  correlationId.ts     # request correlation IDs
  logger.ts            # structured logging
  pdc/                 # PDC API client and its errors
  core/
    defineTool.ts      # tool registration, result formatting, error handling
    pagination.ts      # cursor and limit inputs, nextCursor and total outputs
    responseShaping.ts # summary and full detail
    toolResults.ts     # success and error results
    registerModules.ts
  modules/
    index.ts           # the modules this server offers
    types.ts           # the module manifest
    <domain>/          # one PDC domain, e.g. health or reference
```

Modules call the API only through `pdc/`.

## The module manifest

Each module exports a manifest from `modules/<domain>/index.ts`, and
`modules/index.ts` lists it:

```ts
const healthModule: PdcModule = {
	name: 'health',
	requiredScopes: [],
	tools: [checkHealth],
	resources: [],
	prompts: [],
	skills: [],
};
```

- `requiredScopes` decides which callers see the module's tools.
- `requiresService` (optional) keeps a module hidden until the service supports
  it, so this server can ship ahead of or behind the service.
- `skills` links tools to the service-hosted skills that explain them, for use
  in descriptions and docs.

Build each tool with `defineTool`. It takes zod input and output schemas and a
handler that returns plain data, and it formats results, turns PDC API errors
into tool errors and logs each call. `checkHealth` in `modules/health/` is a
small working example, and `listBaseFields` in `modules/reference/` shows a
tool that calls the PDC API.

## Tool conventions

### Naming

`pdc_<verb>_<object>` in snake_case, at most 64 characters. Verbs come from a
fixed set:

| Verb              | Meaning                                  | Annotations                            |
| ----------------- | ---------------------------------------- | -------------------------------------- |
| `list` / `search` | Paged collection, optional query         | read-only                              |
| `get`             | One record by ID or natural key          | read-only                              |
| `check`           | Read-only evaluation (validate, compare) | read-only                              |
| `prepare`         | Build a draft; no PDC data changes       | not read-only (writes the draft store) |
| `submit`          | Commit a draft to PDC                    | not read-only, not idempotent          |
| `cancel`          | Abandon a draft or task                  | destructive on the draft only          |

### Descriptions

Say when to use the tool, when not to, and which tool usually comes next. Name
the skill that covers the workflow. Keep descriptions factual; skills carry the
procedure.

### Inputs

Accept natural keys where users have them (base field short codes, EINs)
alongside PDC IDs. Express enumerations as JSON Schema `enum`. Validate before
calling the API.

### Outputs

- Always declare an `outputSchema` on the tool, and return matching
  `structuredContent` plus the same JSON as text.
- Be concise by default. Reads that return large records take a
  `detail: "summary" | "full"` parameter.
- Paginate with an opaque `cursor` in and `nextCursor` and `total` out, with a
  hard cap on page size so one call cannot flood the model's context.
- Leave out repetitive or read-only noise (nested base field objects on every
  value, audit metadata) unless `detail` is `"full"`.
- Compute facts a model would otherwise get wrong, such as whether a value is
  stale, until the service provides them.

### Errors

Report tool execution failures as `isError: true` with an actionable message
translated from the API error: what failed, which field, what to try next.
Use protocol errors only for malformed calls. When access is denied, say only
that access is missing, never how to gain more.

### Sensitivity

Never return base fields classified `forbidden`. Tag `restricted` values in
output so skills and clients can handle them.
