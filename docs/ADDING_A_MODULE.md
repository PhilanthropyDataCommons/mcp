# Adding a module

How to expose a new PDC capability to MCP clients. Each PDC domain is a module
with the same shape, so adding a capability means adding or extending one
module rather than restructuring the server.

## Checklist

1. Confirm the PDC service supports the capability. If it does not, file a
   service issue first.
2. Choose the MCP primitive (below).
3. For reads, add `list`, `search` or `get` tools with output schemas and
   summary shaping.
4. For writes, add a `prepare` and `submit` pair, so a person confirms every
   change before it is made.
5. Add or update the related skill in the PDC service.
6. Add contract tests against a service instance.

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
