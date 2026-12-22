# Deployment and verification

The project needs a running Node process, a persistent local disk, HTTPS and WebSocket upgrades on the same hostname. A static site cannot serve the simulator or API. A suspended process does not create deliveries.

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
- Run the following on a time-synchronised machine against your own service. It makes 50 connections, checks four common deliveries, and compares reconnect with HTTP replay. The source timestamp and receiving clock must be in sync.

```sh
node scripts/live-check.js https://YOUR-HOST
```

The local checks do not guarantee a public latency target or availability through January 31. Keep the host running and monitor it independently.
