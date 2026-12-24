# Wedding upload monitoring

Cloudflare runs `wedding-monitor` with no public Worker route. Keep these bindings when updating the module.

| Binding | Purpose |
| --- | --- |
| STATE | KV namespace wedding-monitor-state, key health |
| TOKEN | Worker secret accepted by the app's /api/health route |
| TO | Verified notification recipient |
| MAIL | Send Email binding restricted to that recipient |

Use UTC triggers `*/30 * * * *`, `*/10 * 16,17 4 *` and `* * 17,18 4 *`. The Worker selects one trigger per Eastern date. It checks every 30 minutes normally, every ten on April 16, 2027 and every minute on April 17, 2027.

The public check looks for the file input and submit button. Backend checks activate on the first authenticated health response. Until then, a 404 means pending. After activation, a missing endpoint counts as a failure. Verify that the activation email arrives after deploying the route. Look for `active: true` and recent timestamps in KV. A stale timestamp means the monitor itself needs investigation.

The endpoint returns no guest names, asset IDs, database credentials or keys. The upload key needs asset.upload and albumAsset.create. Reading the album also requires album.read. The gallery key needs asset.download. A failing album read can indicate missing read permission even when uploads work. Never grant administrator access for monitoring. No files are uploaded during checks.

Two consecutive failures open an incident except on April 17, 2027 Eastern, when the first failure triggers a Wedding day incident email and Gmail automation. Verify that the automation can reach TrueNAS before the event. A passing check closes it. A new failed or partially completed submission from the last hour alerts at the next poll. Multiple failures in one interval produce one notification. Jobs never marked finished are outside this check. Failed checks for an unreachable dependency do not imply all downstream services are down.

For a frontend outage, check the tunnel and wedding container. For a database outage, check PostgreSQL and the app's DATABASE_URL. For an Immich outage, check the server on TrueNAS first. For upload alerts, read submission_assets.error_message in Prisma Studio. Verify a real photo before the event.

The API checks use a random bearer token. Only its SHA-256 fingerprint is present in the route. On rotation, update the Worker secret and route fingerprint together. Never commit the token. This repository stores source only. Updating the branch does not redeploy the Worker or the container.
