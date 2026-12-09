# TraceHarbor data flow

TraceHarbor has two ways to analyze an export: the browser workbench and the command-line interface. Both call the same pure analysis function in `lib/engine.mjs`, so their trace counts, timings and diagnostics use the same rules.

## Browser workbench

1. The user selects an OTLP JSON export in the workbench. The browser parses the JSON and sends `{ "title": "…", "input": { "resourceSpans": […] } }` to `POST /api/records`.
2. `server/core.mjs` checks the request and calls `domain.mjs` to validate the title and analyze the input. Invalid JSON, structure or limits are returned as a validation error; malformed or oversized HTTP bodies are rejected before domain analysis.
3. `lib/engine.mjs` validates the OTLP structure, span IDs, nanosecond timestamps, span count and time envelope. It converts OTLP attribute values into plain values, masks values whose attribute keys look secret-related, and normalizes trace and span IDs to lowercase.
4. The engine groups spans by trace ID. It parses nanosecond strings as `BigInt` before calculating offsets, duration and `startIso`, avoiding loss of timestamp precision during subtraction. It then calculates parent depth, reports missing parents, cycles and children outside their parent, and derives each span's self time from the union of its direct children's overlapping intervals.
5. The server saves the normalized report and title in the signed-in account's record. The raw uploaded document is not stored. The workbench renders the saved report as a service-filtered waterfall with span details, events, errors and diagnostics. Notes and bookmarks are account-scoped actions on that saved record.

## Command line

`cli.mjs` reads a JSON file and passes its contents directly to `analyzeTraces` in `lib/engine.mjs`; it does not start the server or contact a collector. Its default JSON output includes trace and span counts, errors, p95 envelope duration, service totals, normalized traces and diagnostics.

```sh
node cli.mjs examples/checkout.json
node cli.mjs examples/checkout.json --fail-on-error
```

The second command exits with status `1` if the input contains error spans. Without that flag, successful analysis exits with `0` even when error spans are present. Invalid input or command usage exits with `2`.

## Metrics and interpretation

- `p95Ms` is the nearest-rank 95th percentile of trace-envelope durations, sorted from shortest to longest. It is calculated over traces in this import, not over a time window or a production population.
- A span's `selfMs` is its duration minus the union of the intervals of its direct child spans, clipped to the parent interval. Overlapping children are counted once. This is not a causal critical-path estimate.
- `service.selfMs` sums self time for spans assigned to that service. A trace may contain multiple services and may have more than one root when a parent is absent from the export.
- Key-based masking replaces values for attributes whose keys match password, secret, token, authorization, cookie or API-key patterns. It cannot identify a secret embedded in an ordinary free-text value.

## Saved data and exports

`domain.mjs` stores the analyzed report, title, note and bookmarked `traceId:spanId` keys. Authenticated record routes in `server/core.mjs` filter records by owner. Mutations carry the record version and a unique `requestId`: duplicate requests are idempotent, while a stale version returns a conflict so the client can reload before retrying.

The account CSV export contains one row per saved import with its trace, span, error, p95-envelope and diagnostic totals. The JSON backup contains the complete account-scoped records, including normalized spans, notes and bookmarks. Neither format contains the original uploaded OTLP document.
