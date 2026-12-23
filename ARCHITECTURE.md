# How Krikbuzz Live works

One T20 fixture has the permanent ID `demo`. Each completed match starts a new cycle. The sequence keeps increasing, including on wides and no-balls. The two innings and all user interactions are synthetic demonstration data or actual fan submissions. There is no live sports data vendor.

```mermaid
flowchart TB
  P[React client + service worker] -->|HTTPS| H[Express API]
  P <-->|WebSocket with since| W[Local hub]
  S[250 ms timer or admin tick] --> T[SQLite write transaction]
  H --> T
  T --> D[(SQLite WAL)]
  D -->|history and snapshots| H
  D -->|ordered replay| W
  T -->|after commit| B[Event publisher]
  B --> W
  B <-->|optional| R[Redis pub/sub]
  R <--> W2[Second worker on same host]
  W2 --> D
  B --> A[Asynchronous commentary and recaps]
  A <--> M[Constrained model adapter]
  A --> D
  H <-->|question or moderation| M
  B -->|wickets| N[Web Push]
```

## One delivery

1. Each worker checks the time every 250 ms. A short `BEGIN IMMEDIATE` reads the latest ball inside the write lock. A tick skips if the previous delivery is less than 2.4 seconds old. Admin ticks may advance immediately. Under normal load this produces a ball roughly every 2.5 seconds.
2. The pure reducer in [delivery.js](server/delivery.js) returns a new score and the next pair. Extras add a run without advancing the over. A no-ball grants a free hit. The simulation models a limited outcome set and omits byes, run-outs, reviews, rain adjustments and super overs.
3. The same transaction appends the event, totals the over and settles open picks once. The unique primary key prevents double entry. Even a wide starts an over. The final partial over counts, and an unplayed over is cancelled.
4. After commit the hub publishes the event, including a locally computed line. Model selection, recap generation and wicket notifications run separately. A late commentary event updates the matching sequence without moving the score. The initial historical seed uses local lines.
5. On the next delivery after a finished chase, the match cycle increments. Live rankings accumulate across cycles. The active view retains only its current cycle.

## Data model

| Entity | Key and purpose |
| --- | --- |
| users | Integer ID, unique normalised email, public name, salted scrypt hash and server role |
| sessions | SHA-256 digest of a random 256-bit bearer token, user ID and 24-hour expiry |
| balls | Increasing integer seq, indexed cycle, innings, overNo, runs and JSON snapshot. Commentary may be updated by seq |
| predictions | Unique cycle + innings + overNo + user, bucket, total and nullable points |
| chat | ID, user, text and server timestamp. Only recent messages are returned |
| summaries | Cycle + innings and three grounded highlights |
| subscriptions, vapid | Browser endpoints, subscription secrets and server signing identity. Treat the database as sensitive |
| push_pause | A short lease per endpoint and tab. Expired leases are ignored, and unsubscribing cascades to all leases |

There is one match, so match identity is implicit in the tables. Multiple simultaneous fixtures would need a match ID on every scoped key and separate Redis channels.

## Reconnecting without gaps

Suppose the browser applied 405 and missed 406–410. It opens `/ws?matchId=demo&since=405`. The server queries rows strictly greater than the last sent sequence, 128 at a time. It sets a replay flag to withhold direct fan-out. Each page advances the cursor. The final short read and return to live mode run synchronously. A concurrent 411 is either in replay or delivered next. Duplicate sequence numbers are ignored. A forward gap triggers a database read. A 500 ms sweep repairs committed balls missed by Redis.

The browser requests an optional `markReplay=1` marker to distinguish missed deliveries from live play. It rejects gaps, retries with capped backoff and refreshes chat, standings and recaps after reconnect. A full page visit starts with a current-cycle snapshot. The scorecard is cached separately from auth and chat. HTTP history takes a fixed upper sequence and streams pages of 256, respecting backpressure. Chat and commentary updates are best effort during replay and do not advance the ball cursor.

**Catch-up and rewind serve different purposes.** The client counts deliveries during socket recovery, retaining the latest 250 for the recap. A full page reload has the current cycle only. Rewind takes a local position in that cycle without stopping the socket. At a cycle change the saved replay remains available until the viewer returns to live play. Live chat, picks and audio stay hidden during replay. Each subscribed replay tab requests a renewable 90-second notification mute. Alerts already in transit, a lost network or a suspended tab can still expose a wicket.

**Storage and bandwidth.** The [codec](shared/codec.js) stores versioned, ordered fields, derives redundant flags and rate values, and can read original JSON rows. In low data mode the HTTP snapshot and live frames share this representation. Full JSON remains the default for API consumers. The app skips the stadium image in low data mode. Unchanged commentary no longer generates another database write and socket event.

**Timing.** The local publisher measures elapsed time from creating a delivery through committing it and enqueueing its WebSocket messages. This excludes actual network delivery. The public load check samples server time before and after, intersects clock offset bounds, waits for replay acknowledgements and checks four subsequent common deliveries. Arrival measurements assume stable clocks. Reconnect order is checked separately with a known older cursor over both transports.

## How can the AI avoid inventing numbers?

The database supplies every statistic. [stats.js](shared/stats.js) folds deliveries into per-batter, per-bowler and per-over records. [questions.js](server/questions.js) validates the question, selects the innings and computes a single fact. The model chooses a concise or time-qualified version of that fact. An unsupported query gets a refusal. A timeout or invalid choice yields the computed answer. The UI holds the calculation, the supporting rows and their cutoff sequence fixed as the match continues. A narrow vocabulary can reject valid paraphrases.

With `GGUF_PATH`, a separate Node child process loads a CPU model. It handles one request at a time, prioritises moderation and caps the waiting queue at four. The default response deadline is 4.9 seconds. A timed-out job can continue occupying the worker even after the caller falls back. The main process sends the score first. A worker crash leaves the service in statistics mode until restart. Other profiles use Ollama, a compatible remote chat service or deterministic fallbacks.

Chat checks the rate limit before inference and inside a transaction before storing. Local abuse checks run even without an LLM. Contextual abuse can still evade filtering, particularly when the model is down. Production would also need reporting and review tools.

## What breaks first at 100,000 fans?

A single worker loops over sockets and queues frames. At about 600 bytes per delivery, 100,000 recipients require about 60 MB per ball before TLS, chat and other updates. Egress, open-file limits, slow connections and a reconnect storm are the likely first pressures. That is an estimate, not a measured capacity.

- Shard connections across gateways behind a WebSocket-aware balancer. Keep one ordered producer per fixture and broadcast a single encoded frame per gateway.
- Put the write journal and prediction constraints in partitioned Postgres for multiple hosts. The included two-worker design requires a single host and shared local SQLite storage. Never put WAL files on a network share.
- Retain a durable replay log, cache current snapshots, add reconnect jitter and bound queues. Redis pub/sub alone cannot serve old events.
- Precompute leaderboards and index chat windows. Use distributed quotas, asynchronous moderation workers and a notification queue. Keep subscription keys protected.
- Monitor commit-to-receipt p95/p99, disconnect rates, replay lag, output queue sizes, database lock time and model fallbacks. Test across regions before making a latency claim.
