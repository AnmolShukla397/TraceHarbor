import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Root, Profile, Field, Empty, Footer, Dialog, date } from "./Kit.jsx";
import { Brand, download } from "./UI.jsx";
import {
  JsonEditor,
  parseJSON,
  pretty,
  SavedCheck,
  CodeBlock,
} from "./Workbench.jsx";
import { analyzeTraces, sampleTrace } from "../lib/engine.mjs";
import Tunnel from "./fx/hyperspace-tunnel/Effect.jsx";
import PageFlythrough from "./fx/3d-page-flythrough/Effect.jsx";
import MomentumButton from "./fx/object-click-momentum/Effect.jsx";
import GenieScroll from "./fx/genie-scroll/Effect.jsx";
import "./base.css";
import "./style.css";
const config = {
  id: "traceharbor",
  name: "TraceHarbor",
  tagline: "A home for the slow request.",
  signupTitle: "Keep the evidence close.",
  loginTitle: "Back to the investigation.",
  saved: "Trace import saved.",
  source: "https://opentelemetry.io/docs/specs/otlp/",
  dataNote:
    "TraceHarbor reads uploaded OTLP JSON; it is not a live collector. Durations are trace envelopes, p95 uses nearest rank, and self time subtracts direct-child interval unions. These figures do not establish a causal critical path. Attributes with secret-like keys are redacted during import; this does not detect every sensitive value.",
};
const sample = sampleTrace(),
  report = analyzeTraces(sample),
  ms = (n) => Number(n).toLocaleString(undefined, { maximumFractionDigits: 3 });
function Landing({ onDemo, onLogin, onSignup, busy }) {
  const [progress, setProgress] = useState(0),
    [impulse, setImpulse] = useState(0),
    index = Math.round(progress * 2),
    pages = [
      {
        title: "gateway",
        heading: "POST /checkout",
        code: "span 11111111\n360 ms envelope\nrequest received",
      },
      {
        title: "orders",
        heading: "create order",
        code: "span 22222222\n305 ms duration\n45 ms self time",
      },
      {
        title: "payments",
        heading: "authorize payment",
        code: "span 44444444\n210 ms self time\nERROR · provider timeout",
      },
    ];
  return (
    <>
      <header className="public-nav harbor-nav">
        <Brand config={config} />
        <nav>
          <a href="#one-request">Follow one request</a>
          <button onClick={onLogin}>Sign in</button>
          <button onClick={onSignup}>Create workspace</button>
        </nav>
      </header>
      <main id="main">
        <section className="harbor-hero">
          <div className="hero-copy">
            <h1>Follow the delay.</h1>
            <p>
              Bring an OpenTelemetry export. Find the long spans, inspect the
              evidence and keep the investigation in one place.
            </p>
            <button className="primary" disabled={busy} onClick={onDemo}>
              {busy ? "Opening the trace…" : "Inspect sample trace"}
            </button>
          </div>
          <div className="request-flight" id="one-request">
            <div className="tunnel-background">
              <Tunnel
                progress={progress}
                impulse={impulse}
                onSelect={(v) => {
                  setProgress(v);
                  setImpulse((n) => n + 1);
                }}
              />
            </div>
            <div className="flight-pages" data-ui>
              <PageFlythrough pages={pages} progress={progress} />
            </div>
            <div className="flight-label">
              <span>Checkout request · click a packet for momentum</span>
              <b>
                {pages[index].title} /{" "}
                {index === 2 ? "error observed" : "in progress"}
              </b>
            </div>
          </div>
          <div className="flight-controls">
            <label>
              Fly through the request
              <input
                aria-label="Request flythrough progress"
                type="range"
                min="0"
                max="1"
                step=".01"
                value={progress}
                onChange={(e) => setProgress(+e.target.value)}
              />
            </label>
            <div>
              {["gateway", "orders", "payments"].map((name, i) => (
                <MomentumButton
                  key={name}
                  aria-pressed={index === i}
                  onClick={() => {
                    setProgress(i / 2);
                    setImpulse((n) => n + 1);
                  }}
                >
                  {name}
                </MomentumButton>
              ))}
            </div>
          </div>
        </section>
        <section className="tech-story harbor-story">
          <div>
            <h2>
              Keep the context.
              <br />
              Lose the guesswork.
            </h2>
            <p>
              A long span is a clue. Its children, errors and attributes tell
              the next part of the story.
            </p>
            <p>
              Inspect an actual waterfall, bookmark spans, record a note and
              export normalized JSON. Nothing connects to your production
              services.
            </p>
          </div>
          <div className="genie-proof">
            <GenieScroll
              title="Checkout investigation"
              lines={[
                "gateway      360 ms total",
                "orders        45 ms self",
                "payments     210 ms self",
                "ERROR · provider timeout",
                "overlapping children use a union",
              ]}
            />
            <span>Scroll to fold the illustration into its evidence.</span>
          </div>
        </section>
        <section className="tech-story harbor-facts">
          <article data-ui>
            <h3>Real timestamps.</h3>
            <p>
              Nanosecond strings are parsed with BigInt before relative
              durations are calculated.
            </p>
          </article>
          <article data-ui>
            <h3>Honest self time.</h3>
            <p>
              Overlapping child spans are combined, so their shared time is not
              subtracted twice.
            </p>
          </article>
          <article data-ui>
            <h3>Gaps stay visible.</h3>
            <p>
              Missing parents, cycles and spans outside their parent are
              surfaced as diagnostics.
            </p>
          </article>
        </section>
      </main>
      <Footer config={config} />
    </>
  );
}
function Workspace({ ws }) {
  const [selected, setSelected] = useState(null),
    [traceId, setTraceId] = useState(null),
    [spanId, setSpanId] = useState(null),
    [service, setService] = useState("all"),
    [search, setSearch] = useState(""),
    [modal, setModal] = useState(null);
  const record = ws.records.find((r) => r.id === selected) || ws.records[0],
    r = record?.report,
    trace = r?.traces.find((t) => t.traceId === traceId) || r?.traces[0],
    spans =
      trace?.spans.filter(
        (s) =>
          (service === "all" || s.service === service) &&
          (s.name + " " + s.service)
            .toLowerCase()
            .includes(search.toLowerCase()),
      ) || [],
    span =
      spans.find((s) => s.spanId === spanId) ||
      spans.find((s) => s.error) ||
      spans[0];
  function changeImport(id) {
    setSelected(id);
    setTraceId(null);
    setSpanId(null);
    setService("all");
    setSearch("");
  }
  return (
    <div className="harbor-app">
      <header className="harbor-top">
        <Brand config={config} />
        <span>
          {ws.account.demo
            ? "Example trace · uploaded data only"
            : "Private trace workspace"}
        </span>
        <Profile ws={ws} config={config} />
      </header>
      <main id="main" className="harbor-canvas">
        <div className="harbor-title">
          <div>
            <h1>Trace workbench</h1>
            <p>
              {record
                ? record.title
                : "Bring the request you want to understand."}
            </p>
          </div>
          <button className="primary" onClick={() => setModal("import")}>
            Import OTLP JSON
          </button>
        </div>
        {!record ? (
          <Empty
            title="One request is a useful place to start"
            onAction={() => setModal("import")}
            label="Import a trace export"
          >
            Load an OTLP JSON export with resourceSpans. No collector or
            production credentials are required.
          </Empty>
        ) : (
          <>
            <section className="import-summary" aria-label="Import summary">
              <div>
                <strong>{r.traceCount}</strong>
                <span>traces in import</span>
              </div>
              <div>
                <strong>{r.spanCount}</strong>
                <span>spans</span>
              </div>
              <div>
                <strong className={r.errorCount ? "error-number" : ""}>
                  {r.errorCount}
                </strong>
                <span>error spans</span>
              </div>
              <div>
                <strong>
                  {ms(r.p95Ms)} <small>ms</small>
                </strong>
                <span>p95 trace envelope</span>
              </div>
              <button
                onClick={() => {
                  download(
                    pretty(trace),
                    "traceharbor-trace.json",
                    "application/json",
                  );
                  ws.setNotice("Normalized trace downloaded.");
                }}
              >
                Export selected trace
              </button>
            </section>
            <div className="harbor-filters">
              <Field label="Saved import">
                <select
                  value={record.id}
                  onChange={(e) => changeImport(e.target.value)}
                >
                  {ws.records.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Trace">
                <select
                  value={trace.traceId}
                  onChange={(e) => {
                    setTraceId(e.target.value);
                    setSpanId(null);
                    setService("all");
                  }}
                >
                  {r.traces.map((t) => (
                    <option key={t.traceId} value={t.traceId}>
                      {t.traceId.slice(0, 12)} · {ms(t.durationMs)} ms
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Service">
                <select
                  value={service}
                  onChange={(e) => {
                    setService(e.target.value);
                    setSpanId(null);
                  }}
                >
                  <option value="all">Every service</option>
                  {trace.services.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Find a span">
                <input
                  type="search"
                  placeholder="Name or service"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setSpanId(null);
                  }}
                />
              </Field>
            </div>
            <div className="trace-layout">
              <section className="waterfall">
                <div className="waterfall-heading">
                  <h2>
                    {spans.length} of {trace.spanCount} spans
                  </h2>
                  <span>
                    {date(trace.startIso)} · {trace.rootCount} roots
                  </span>
                </div>
                <div className="waterfall-axis">
                  <span>Span / service</span>
                  <div>
                    <span>0 ms</span>
                    <span>{ms(trace.durationMs / 2)}</span>
                    <span>{ms(trace.durationMs)} ms</span>
                  </div>
                </div>
                {spans.length ? (
                  spans.map((s) => (
                    <button
                      key={s.spanId}
                      className={
                        "span-row " +
                        (span?.spanId === s.spanId ? "selected" : "")
                      }
                      onClick={() => setSpanId(s.spanId)}
                      aria-label={"Inspect " + s.name + " in " + s.service}
                    >
                      <span
                        className="span-identity"
                        style={{ paddingLeft: Math.min(s.depth, 8) * 10 }}
                      >
                        <strong>{s.name}</strong>
                        <small>
                          {s.service}
                          {s.error ? " · ERROR" : ""}
                        </small>
                      </span>
                      <span className="span-track">
                        <i
                          className={
                            (s.error ? "failed " : "") +
                            (s.durationMs === 0 ? "instant" : "")
                          }
                          style={{
                            left:
                              (trace.durationMs
                                ? (s.offsetMs / trace.durationMs) * 100
                                : 0) + "%",
                            width:
                              (trace.durationMs
                                ? (s.durationMs / trace.durationMs) * 100
                                : 0) + "%",
                          }}
                        />
                        <span>{ms(s.durationMs)} ms</span>
                      </span>
                    </button>
                  ))
                ) : (
                  <Empty title="No spans match this view">
                    Clear the search or choose another service.
                  </Empty>
                )}
                <p className="waterfall-note">
                  Envelope {ms(trace.durationMs)} ms. Child spans may overlap.
                  This timeline does not infer a causal critical path.
                </p>
              </section>
              <aside className="span-inspector">
                {span ? (
                  <>
                    <div className="inspector-title">
                      <span>{span.service}</span>
                      <b>{span.error ? "ERROR" : "SPAN"}</b>
                    </div>
                    <h2>{span.name}</h2>
                    <dl>
                      <div>
                        <dt>Duration</dt>
                        <dd>{ms(span.durationMs)} ms</dd>
                      </div>
                      <div>
                        <dt>Self time</dt>
                        <dd>{ms(span.selfMs)} ms</dd>
                      </div>
                      <div>
                        <dt>Start offset</dt>
                        <dd>{ms(span.offsetMs)} ms</dd>
                      </div>
                    </dl>
                    {span.statusMessage && (
                      <p className="span-error">{span.statusMessage}</p>
                    )}
                    <SavedCheck
                      key={record.id + span.spanId}
                      checked={record.bookmarks.includes(
                        span.traceId + ":" + span.spanId,
                      )}
                      disabled={ws.busy}
                      label="Bookmark this span"
                      onSave={() =>
                        ws.act(record, "bookmark", {
                          spanKey: span.traceId + ":" + span.spanId,
                        })
                      }
                    />
                    <h3>Attributes</h3>
                    <CodeBlock value={span.attributes} />
                    <details className="resource-details">
                      <summary>Resource attributes</summary>
                      <CodeBlock value={span.resourceAttributes} />
                    </details>
                    {span.events.length > 0 && (
                      <>
                        <h3>Events</h3>
                        <CodeBlock value={span.events} />
                      </>
                    )}
                    <span className="span-id">{span.spanId}</span>
                  </>
                ) : (
                  <p>No span selected.</p>
                )}
              </aside>
            </div>
            <section className="trace-diagnostics">
              <div>
                <h2>Import diagnostics</h2>
                <span>{r.diagnostics.length} observations</span>
                <button onClick={() => setModal("note")}>
                  Investigation note
                </button>
                <button onClick={() => ws.exportData()}>
                  Export import summary
                </button>
              </div>
              {r.diagnostics.length ? (
                <ul>
                  {r.diagnostics.slice(0, 20).map((d, i) => (
                    <li key={i}>
                      <b>{d.kind}</b> · {d.spanId.slice(0, 8)} · {d.message}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No parent-chain or containment diagnostics were detected.</p>
              )}
              {record.note && (
                <p className="investigation-note">{record.note}</p>
              )}
            </section>
            <p className="coverage-note">{r.scope}</p>
          </>
        )}
      </main>
      {modal === "import" && (
        <ImportForm
          ws={ws}
          onClose={() => setModal(null)}
          onSaved={(rec) => {
            changeImport(rec.id);
            setModal(null);
          }}
        />
      )}
      {modal === "note" && record && (
        <NoteForm ws={ws} record={record} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
function ImportForm({ ws, onClose, onSaved }) {
  const [title, setTitle] = useState(""),
    [text, setText] = useState("");
  async function save(e) {
    e.preventDefault();
    let input;
    try {
      input = parseJSON(text, "OTLP JSON");
    } catch (err) {
      ws.setError(err.message);
      return;
    }
    const r = await ws.create({ title, input });
    if (r) onSaved(r);
  }
  return (
    <Dialog
      title="Import OpenTelemetry traces"
      onClose={onClose}
      className="wide-dialog"
    >
      <form onSubmit={save}>
        <Field label="Import name">
          <input
            required
            maxLength="100"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <JsonEditor
          label="OTLP JSON"
          value={text}
          onChange={setText}
          maxBytes={400000}
          onError={ws.setError}
          rows={16}
        />
        <p className="field-help">
          OTLP JSON resourceSpans / scopeSpans / spans. Up to 600 spans and 400
          KB. Raw input is not retained; normalized spans are saved. Secret-like
          attribute keys are masked, but other sensitive values may remain.
        </p>
        <div className="dialog-actions">
          <button
            type="button"
            onClick={() => {
              setText(pretty(sampleTrace()));
              if (!title) setTitle("Checkout trace example");
            }}
          >
            Load example export
          </button>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={ws.busy}>
            {ws.busy ? "Normalizing…" : "Import traces"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
function NoteForm({ ws, record, onClose }) {
  const [note, setNote] = useState(record.note);
  return (
    <Dialog title="Investigation note" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (await ws.act(record, "note", { note })) onClose();
        }}
      >
        <Field label="Investigation note">
          <textarea
            rows="6"
            maxLength="3000"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={ws.busy}>
            Save note
          </button>
        </div>
      </form>
    </Dialog>
  );
}
createRoot(document.getElementById("root")).render(
  <Root config={config} landing={Landing}>
    {(ws) => <Workspace ws={ws} />}
  </Root>,
);
