# HTTP and WebSocket contract

The only match ID is `demo`. Use JSON and send `Authorization: Bearer <token>` for fan and admin actions. Errors contain an `error` string. Admin users can use all fan routes.

| Method and path | Body or query | Response |
| --- | --- | --- |
| GET /api/health | | `{"status":"ok"}` |
| GET /api/time | | Unix milliseconds in serverTime, plus lastPublish with seq and elapsedMs from delivery creation to local socket enqueue, null before first local publish |
| POST /api/auth/signup | email, password (8–256 chars), name (1–36 chars) | token, user. Attempts to supply a role are ignored |
| POST /api/auth/login | email, password | token, user |
| GET /api/auth/me | bearer | user |
| POST /api/auth/logout | bearer | 204 |
| GET /api/matches | | matches array including nextOver and lastBall |
| GET /api/matches/demo | | match, balls in this cycle, summaries, chat and leaderboard |
| GET /api/matches/demo/balls?since=42 | non-negative sequence, defaults to zero | balls array in ascending order, excluding 42 |
| POST /api/matches/demo/predictions | bearer, innings, over, bucket, optional cycle | prediction or 409 for a locked or duplicate entry |
| GET /api/matches/demo/predictions | bearer | last 20 predictions |
| GET /api/matches/demo/leaderboard | | leaderboard with up to 100 entries |
| POST /api/matches/demo/chat | bearer, text | message, 422 for abuse, 429 for a sixth post in ten seconds |
| GET /api/matches/demo/chat | | up to 60 chat messages, oldest first |
| POST /api/matches/demo/ask | question | answer, seq and source (model, stats or refusal). Supported answers include evidence with cycle, innings, team, through, formula and contributing deliveries |
| POST /api/matches/demo/simulate | admin bearer, empty JSON object | one new ball. Fans receive 403, unauthenticated users 401 |
| GET /api/push/key | | server public key |
| POST /api/push | PushSubscription JSON | 204 |
| DELETE /api/push | endpoint | 204 |
| POST /api/push/quiet | endpoint, subscription auth, session UUID, paused boolean | 204. A tab renews its replay mute every 45 seconds. A stale mute expires after 90 seconds |

Use the current `nextOver` object from the match listing. Innings and overs start at one. The three bucket strings are `0-5`, `6-10` and `11+`. A null nextOver means that a final over is already underway.

```json
{"innings":2,"over":8,"bucket":"6-10"}
```

Connect to `/ws?matchId=demo&since=42` on the same host with ws or wss. Only ball events advance the cursor. Every ball includes type, seq, timestamp in Unix milliseconds, matchId, cycle, innings, over, ball, team, batter, bowler, legal, wicket, runs, batRuns, label, score and end flags. The live server includes a fast commentary line. Historic seed balls render from the same local templates. Overs are display strings such as `6.2`, meaning 38 legal balls. Rate is runs × 6 divided by the legal count.

Other event types are `chat`, `leaderboard`, `commentary` (updates a prior seq) and `summary`. Clients can opt into the one-time `caughtUp` event with `markReplay=1`. Never use a commentary update as a reconnect cursor.

The optional `lite=1` query on the match snapshot and socket replaces delivery objects with type, seq, cycle and a compact body. Decode with [the shared codec](../shared/codec.js). The default API and HTTP history always return full deliveries.
