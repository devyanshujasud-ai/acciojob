# Deployment and verification

The project needs a running Node process, a persistent local disk, HTTPS and WebSocket upgrades on the same hostname. A static site cannot serve the simulator or API. A suspended process does not create deliveries.

## Current public demo

[Open Krikbuzz Live](https://krikbuzz-live-production-d91621db.up.railway.app/) · [Health](https://krikbuzz-live-production-d91621db.up.railway.app/api/health) · [Public timing checks](https://github.com/devyanshujasud-ai/acciojob/actions/workflows/live.yml)

The hosted release runs one Railway service with a volume at `/data`, `DB_PATH=/data/storage/live.sqlite`, `HOST=0.0.0.0`, `PORT=3000`, `TRUST_PROXY=1` and production mode. The database, VAPID identity and sequence persist across deployments. The optional two-worker Redis configuration is exercised in CI.

The native Railway GitHub connection was unavailable. The service uses the public `node:22-bookworm` image and a full commit SHA in `APP_REVISION`. At startup it fetches the corresponding archive from GitHub codeload, unpacks it in a temporary directory, gives the node user access to that directory and the storage directory, and switches to that user. It installs locked dependencies including build tools, builds the client, installs the optional native inference package with lifecycle scripts disabled and verifies the pinned model. A successful model download enables `GGUF_PATH=data/smollm.gguf`. The server starts with `node server/index.js`. A failed optional install or model download leaves local scorecard rules available.

**Releasing changes.** Pushing to GitHub alone leaves the running version unchanged. After CI passes, set `APP_REVISION` to the full public SHA of the desired revision and deploy the variable change. Verify health, the increasing match sequence and the model status. To roll back, pin an earlier compatible revision that can read the current database format. Keep the volume attached. A restart may interrupt service while GitHub, npm and the model host are contacted. A prebuilt image would remove these startup dependencies.

**Availability.** The [Railway trial terms](https://docs.railway.com/pricing/free-plan) specify a 30-day or $5 limit, whichever comes first. Services stop when the trial ends. This demo requires a hosting decision and a redeploy before that limit to cover 31 January. Check credits and volume usage independently. No paid upgrade is part of the project.

## One service

1. Connect the repository to a container host. Use the root Dockerfile. The equivalent native Node commands are `npm ci && npm run build` and `npm start`. Install dev dependencies during the build because Sharp generates the icons.
2. Mount a persistent volume at `/data` writable by the container's node user (UID 1000). Use `DB_PATH=/data/live.sqlite`, `HOST=0.0.0.0` and the port assigned by the host. Keep one replica with a non-sleeping service. Route health probes to `/api/health`. If the platform mounts root-owned volumes, set the volume ownership before starting the app.
3. Add the variables from [.env.example](../.env.example) in the hosting dashboard. Configure `TRUST_PROXY=1` only behind one trusted proxy. Set a contact address for VAPID. Keep the DB and generated signing keys across deploys. Do not expose the database as a public asset.
4. Configure a provider reachable from the server. The developer's local Ollama address will not work inside a cloud container. For a compatible cloud endpoint set the full chat completions URL, model ID and secret API key. Limit provider spend and check quota. Roughly 34,560 balls per day at 2.5 seconds each means that per-ball model calls can become expensive. No subscription or hosting account is included.
5. Set private admin credentials only if needed. Do not publish admin credentials. Back up SQLite with an online backup tool. Monitor data volume, errors, model availability and replay latency. A continuous month at the current cadence adds roughly one million deliveries. Size storage accordingly.

For example, follow the host's [Railway volume guide](https://docs.railway.com/reference/volumes) or [Render disk guide](https://render.com/docs/disks). Check the host's current pricing and availability before provisioning. [Render's free service](https://render.com/docs/free) lacks persistent disks.

## Smoke test after deployment

- Open the URL in a fresh private window. Verify a ball arrives within three seconds and scores update in two tabs. Reload after a temporary network disconnect. Check the missed-play recap.
- Use a test account to join chat, submit a pick and verify the result after the over. Try a duplicate and a locked over. Confirm the server rejects a fan simulation request.
- Ask who is the top scorer. Compare the answer to the batting table at that sequence. Ask for tomorrow's weather and expect a refusal. Verify actual model requests in private provider metrics.
- In a supported browser, allow notifications explicitly and confirm a wicket notification. Revoke it from the bell. Verify a spoken question and a saved offline scorecard on the target phone.
- Run the following against your own service. The first command checks 50 connections, four common live deliveries and ordered replay. The second uses a clean Chrome profile and reads public match data without creating an account.

```sh
node scripts/live-check.js https://YOUR-HOST
node scripts/check-site.js https://YOUR-HOST
```

The timing script uses five clock samples on each side of the test to bound the offset. It records join time separately and fails when it cannot establish an upper bound below one second. It assumes stable clocks. Sampled publish time shows local server work through socket enqueue. Browser delivery also depends on the network. See the [evaluation report](../REPORT.md) for measured runs.
