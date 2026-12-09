# TraceHarbor

An offline-input OTLP JSON trace workbench for inspecting latency and errors.

![TraceHarbor workbench](qa/workspace-1440.png)

## Why it exists

Trace exports are hard to investigate without access to a full observability deployment. TraceHarbor makes an exported request explorable, with accurate relative timing and explicit diagnostics.

## What works

- Import standard OTLP JSON resourceSpans/scopeSpans/spans and group them by trace.
- Parse nanosecond timestamps using BigInt before calculating relative milliseconds.
- Inspect a service-filtered waterfall, attributes, events, errors and normalized span identifiers.
- Calculate self time using the union of direct-child intervals, avoiding double subtraction of overlaps.
- Report missing parents, parent cycles and children outside their parent.
- Bookmark spans, keep investigation notes and export normalized traces, CSV summaries and account backups.

## Run the included build

Install **Node.js 24 or newer**. No API key, Python, database service or global npm package is required.

```sh
cd traceharbor
npm start
```

Open [http://localhost:8942](http://localhost:8942). The release ZIP includes a prebuilt server, so `npm start` works without installing dependencies. Use the sample workspace for invented data, or create an account. Accounts and records persist in `.data/workspace.sqlite3` across restarts. Sign out through the profile menu.

If the port is occupied, set `PORT=8951 npm start` and open that local port. `APP_DB=/absolute/path/workspace.sqlite3` selects another database file. The local server deliberately binds only to loopback.

## Build from source

```sh
npm ci
npm test
npm run build
npm start
```

After editing source, run `npm run build` again; the local server reloads the built worker. `npm run dev` starts the same local server and is not a source hot-reload compiler. Do not run npm with sudo. If your global npm cache is not writable, use `npm ci --cache /tmp/traceharbor-npm-cache`.

## Command line

```sh
node cli.mjs examples/checkout.json
node cli.mjs examples/checkout.json --fail-on-error
```

Five invented spans form a 360 ms trace. Orders takes 305 ms and has 45 ms self time after overlapping child intervals are combined. The payment span records an error. No production service is contacted.

## Scope and limits

Uploaded OTLP JSON only; no live collector, backend credentials, sampling repair or arbitrary vendor export support. Up to 600 spans, 400,000 input characters and a seven-day span/trace envelope. IDs must be nonzero hexadecimal strings; nanoseconds must be decimal strings. p95 uses nearest rank over imported trace envelopes. Self time is not a causal critical path. Attributes with secret-like keys are masked; arbitrary free-text secrets may remain. Raw uploaded JSON is not retained, but normalized spans and notes are stored. CLI exit codes: 0 = successful analysis, 1 = observed error spans when --fail-on-error is set, 2 = invalid input or usage.

## Architecture

- React 19, native forms/dialogs and CSS/Canvas/Web Animations for the interface.
- Original motion components under `web/fx`. A bounded WebGL hyperspace corridor, layered 3D page flythrough, spring-driven click momentum and a scroll-folding evidence illustration.
- Node.js 24 HTTP server, Node SQLite and Web Crypto; no external auth provider.
- Pure JavaScript engine in `lib/engine.mjs`, shared by the interface, API and CLI.
- esbuild bundles static assets into a self-contained worker in `dist/server/index.js`.
- Local font files and their OFL licenses are included. Dependency licenses are collected in `THIRD_PARTY_NOTICES.md`.
- No third-party scripts, analytics, remote fonts or AI requests run in the browser.

See [the data-flow and architecture guide](docs/data-flow.md) for how uploaded OTLP JSON moves through validation, analysis, persistence and display.

## API

All routes live under `/api`. Signup/login/demo return the account and a CSRF token; keep the HttpOnly session cookie and send the token as `x-csrf-token` on authenticated mutations. The JSON account API is same-origin.

| Route | Purpose |
|---|---|
| `POST /signup` | Create an account with name, email and password (8–128 characters) |
| `POST /login` | Sign in with email and password |
| `POST /demo` | Create a separate sample workspace |
| `GET /me` | Restore account and CSRF token |
| `PATCH /profile` | Update the workspace name |
| `POST /logout` | Revoke the session |
| `GET /records` | List this account's records |
| `POST /records` | Create and validate a domain record |
| `GET /records/:id` | Read an account-owned record |
| `POST /records/:id/actions` | Apply a domain action with version and requestId |
| `DELETE /records/:id` | Delete with the current version |
| `GET /export` | Download a CSV summary |
| `GET /export?format=json` | Download a complete account-data backup |

`POST /api/records` accepts `{title,input}` where input is the OTLP JSON object. Actions: `bookmark` with `spanKey` (`traceId:spanId`), `note` with `note`.

Every action includes `action`, the saved integer `version`, and a unique `requestId`. Repeating the same request is idempotent. Conflicting edits return 409; reload the record before trying again. Unknown/private IDs return 404. Validation errors return 422. Missing authentication returns 401. Rejected origin/CSRF checks return 403.

## Quality checks

`npm test` runs 10 engine, CLI and domain regression tests with Node's test runner. CI runs source installation, tests and a production build on Node 24. Collection-level tests additionally cover authentication, authorization, browser journeys, responsive layouts and the motion components; see `qa/VERIFICATION.md` for the observed results and limits.

Reduced motion removes travel and continuous animation. Keyboard/touch controls provide alternatives to pointer-driven effects. The native pointer is never replaced. Effects do not delay data operations.

## Repository

[GitHub source](https://github.com/AnmolShukla397/TraceHarbor). Source, reproducible examples, tests and a runnable prebuilt distribution are included.

## 1.1 update

The hero now contains clickable 3D packets with physical momentum, and the workbench exposes resource attributes. Existing saved data uses the same schema. Keep `.data` when upgrading.
