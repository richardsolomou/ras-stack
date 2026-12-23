# ras-stack

## 6.2.0

### Minor Changes

- eca35be: The Changesets release workflow takes an `environment` input. Its release job runs in that GitHub environment, so `CHANGESETS_TOKEN` can be a secret of an environment that only the default branch reaches.

## 6.1.0

### Minor Changes

- 4e3bbe8: The Dokploy preview deploy and prune workflows take a `deploy-environment` input. Their Dokploy job runs in that GitHub environment, so `DOKPLOY_API_KEY` can be a secret of an environment that only the default branch reaches, and they no longer require the key as a passed secret.

## 6.0.6

### Patch Changes

- 39aadbb: Pull the BuildKit and QEMU binfmt builder images from `mirror.gcr.io` instead of Docker Hub, which refuses anonymous pulls from GitHub-hosted runners. `publish-production-image`, `resolve-container-image`, and the Dokploy preview build workflow take `buildkit-image` (and the preview build `binfmt-image`) inputs to override the mirror.

## 6.0.5

### Patch Changes

- edc6997: The release workflow no longer fails a release whose candidate CI run needed approval: it waits for the re-run attempt to start before watching it, waits up to five minutes for the candidate's validation run, and gives each attempt of a re-run release its own candidate branch.

## 6.0.4

### Patch Changes

- fa0fbdd: Create and delete the Cloudflare DNS record of a preview deployed through a custom `deploy-script`, as the built-in commands already do.

## 6.0.3

### Patch Changes

- 427abde: Delete a closed pull request's preview when the caller runs `deploy-dokploy-preview.yml` on `pull_request` `closed`, since GitHub now blocks `pull_request_target` on public repositories by default.
- c5ff39a: Retry the pnpm download in `setup-js` once when the npm registry stops responding partway, after a minute instead of five.

## 6.0.2

### Patch Changes

- 5a48c01: Read only the `Version` line in `setup-playwright`, so the install pnpm 11 runs before `pnpm exec` when `node_modules` is out of date no longer breaks the step's output.

## 6.0.1

### Patch Changes

- c17d7b4: Turn off `unicorn/no-useless-spread` in the lint presets. It judges by method name, so its fix turned `[...table.index.filter(key)]` from a SpacetimeDB module, which returns an iterator, into the bare iterator and broke `.length` and `.some` on the result.

## 6.0.0

### Major Changes

- 09cbe9d: Replace the runtime helpers and managed installs with copy-and-own recipes. The package now ships only the TypeScript and Oxlint presets under `config/`, the `ras preview` command, and the `ras-stack/preview/dokploy` export.

  Removed:

  - the runtime entrypoints `ras-stack/auth`, `auth/client`, `auth/react`, `email`, `database`, `database/sqlite`, `database/libsql`, `database/postgres`, `conformance`, `posthog`, `posthog/proxy`, `posthog/react`, `posthog/server`, `realtime`, `realtime/client`, `realtime/react`, `runtime`, `server`, `spacetime`, `tanstack/client`, `tanstack/middleware`, `tanstack/server`, `query`, `uploads`, and `vite`, with their optional peer dependencies;
  - managed installs: `ras.config.ts`, `ras-stack/config`, the pnpm hook (`pnpmfile.mjs`), generated `.ras/` presets, and the `ras sync`, `update`, `typecheck`, `lint`, `format`, `dev`, `build`, `test`, `e2e`, `exec`, and `audit` commands;
  - `ras assets`, `ras changesets check`, and `ras realtime`;
  - the `update-stack.yml` reusable workflow's behaviour: it now only prints a notice, so scheduled callers keep passing until they are deleted.

  Applications move to the recipes with the `ras-recipes` skill. See [Migrate from v5](https://github.com/richardsolomou/ras-stack/blob/main/docs/upgrades.md).

## 5.5.6

### Patch Changes

- 1647b15: Cache the verified SpacetimeDB release archive in `setup-spacetime`, so that a GitHub release outage no longer fails jobs for a version already downloaded.

## 5.5.5

### Patch Changes

- d4a63eb: Keep retrying the SpacetimeDB download in `setup-spacetime` for about a minute, so that a brief GitHub release outage no longer fails the job.

## 5.5.4

### Patch Changes

- 6d5ff60: Install posthog-node 5.61.2, posthog-js 1.445.3 and @posthog/rollup-plugin 1.6.2, so that server applications can send PostHog transactional emails with `posthog.emails.send`.

## 5.5.3

### Patch Changes

- a6493b7: Install Better Auth 1.7.14, so that applications can keep `@better-auth/*` plugins on the same version as the core.

## 5.5.2

### Patch Changes

- 19c7c0f: Build arm64 preview images on a native ARM runner with a 30-minute timeout, so that emulated builds no longer crash or hang for hours.

## 5.5.1

### Patch Changes

- 73cd699: Require nodemailer 9.0.3 or later, the first version that upgrades a supplied socket to TLS, so that a `secure` SMTP connection with `timeoutMs` never sends credentials in cleartext.
- 1a84fda: Close the SMTP connection when a send or verification passes `timeoutMs`, so that a server that trickles bytes cannot keep the socket open after the caller gave up.

## 5.5.0

### Minor Changes

- 8b9f230: Accept a TLS server name in the SMTP configuration so that applications can connect to an address they resolved and checked while still verifying the certificate for the original hostname, and accept a timeout so that a slow or unresponsive server cannot hold a send or verification open.

## 5.4.0

### Minor Changes

- edc3c80: Accept attachments, a sender display name, and a reply-to address on email messages so that applications can send branded email, such as one with an inline logo, without changing the configured sender address.

## 5.3.0

### Minor Changes

- 839bb7b: RPC failures, logs, and exceptions now name the server function they happened in, and a thrown 5xx `Response` is reported with its status instead of passing silently.

## 5.2.3

### Patch Changes

- ee855b1: Clear the realtime client and subscription hooks' values whenever their connection is torn down, so that a caller never holds a disconnected client after its inputs change.

## 5.2.2

### Patch Changes

- 4bc2166: Skip removing the image builder at the end of jobs on GitHub-hosted runners, which took up to a minute per build.

## 5.2.1

### Patch Changes

- cd3cf68: Record server functions that throw a 4xx `Response` with the `refused` outcome and an `http.response.status_code` span attribute, instead of marking their span and request metric as errors.

## 5.2.0

### Minor Changes

- 835aa6f: Deploy Dependabot previews without approval when `dependabot-environment` is an empty string.

## 5.1.0

### Minor Changes

- fd04522: Open coordinated stack upgrade pull requests through an opt-in reusable GitHub workflow.

## 5.0.0

### Major Changes

- 016b58c: Manage opted-in runtime and development dependencies through native pnpm hooks, bundled tooling presets, and coordinated CLI upgrades.

## 4.4.2

### Patch Changes

- db711ec: Key the cached Playwright browser by runner architecture so ARM runners do not restore an x86 browser.

## 4.4.1

### Patch Changes

- 627f085: Allow preview workflows to build a single target platform and select a matching deployment runner for ARM hosts while retaining the x86 defaults.

## 4.4.0

### Minor Changes

- d92d8a1: `dokployPreviewFromEnvironment` also returns its `applicationName` and `hostname` functions, so callers derive preview names from the same source.

### Patch Changes

- d92d8a1: Fix several edge cases found while simplifying the package:

  - `spacetime` accepts plain HTTP to every loopback host, including `[::1]` and `127.0.0.0/8`, as documented.
  - `persistedSecret` rejects a zero-byte secret instead of persisting an empty string.
  - `CentrifugoPublisher` no longer stalls when publishing to an empty channel name.
  - `ras assets sync` rejects asset paths that resolve to their parent directory, so a `.` destination can no longer delete the server build.
  - `ras` prints command errors without a stack trace, and `ras realtime` accepts `--option=value`.
  - `ras preview` always names its check `PR preview deploy`; `PREVIEW_CHECK_NAME` is no longer read.

## 4.3.0

### Minor Changes

- c665743: Let `publish-production-image` callers turn off SBOM and provenance attestations and choose the BuildKit cache mode.

## 4.2.0

### Minor Changes

- d48bc77: Add `deleteSpacetimeDatabase` to `ras-stack/spacetime`, which treats a missing database as already deleted.
- 6d51c88: Add `ras-stack/spacetime` for server-side SpacetimeDB HTTP calls and module publishing through the migration planner.

## 4.1.0

### Minor Changes

- 49fddec: Add the `check-spacetime-bindings` action, which regenerates SpacetimeDB client bindings and fails when the committed ones are stale.

## 4.0.0

### Major Changes

- 3c229b4: Remove exports no consuming application imports. The `ras` commands and reusable workflows keep working.

  - Entrypoints `ras-stack/build`, `ras-stack/changesets`, and `ras-stack/preview/github`: use `ras assets`, `ras changesets check`, and `ras preview <state>`.
  - Entrypoint `ras-stack/posthog/client`: `PostHogIntegration` applies the browser options, and the SDK's tracing headers carry the person and session.
  - Application rate limiting: `createRateLimit`, `memoryRateLimitStore`, `rateLimitTable`, `forwardedClientAddress`, `sqliteRateLimitStore`, `postgresRateLimitStore`, and `assertRateLimitStoreConformance`. `standardRateLimitOptions` still covers the Better Auth routes.
  - Realtime presence: `watchSubscriptionPresence` and `useRealtimePresence`. Use the Centrifuge subscription's `presence()` and `join`/`leave` events.
  - `ras-stack/auth`: `acceptedOrigins`, `requireSameOrigin`. Use `validSameOriginRequest` or `requireTanStackMutationOrigin`.
  - `ras-stack/conformance`: `ConformanceError` and the auth secret, health handler, PostHog browser, PostHog request, realtime publisher, realtime token, and SMTP configuration assertions.
  - `ras-stack/database/postgres`: `closeDrizzlePostgres`, `migrateDrizzlePostgres`, `redactedPostgresUrl`. Call `connection.client.end()` and Drizzle's `migrate()` directly.
  - `ras-stack/database/sqlite`: `configureSqlite`. Pass `pragmas` to `openSqliteClient`.
  - `ras-stack/email`: `createAuthEmailHandler`, `createSmtpTransport`. Use `standardAuthEmails` and `createSmtpDelivery`.
  - `ras-stack/posthog`: `POSTHOG_DISTINCT_ID_HEADER`, `POSTHOG_SESSION_ID_HEADER`, `postHogHttpUrl`.
  - `ras-stack/posthog/proxy`: `POSTHOG_DEFAULT_INGEST_PATH`. The default path stays `/t`.
  - `ras-stack/posthog/react`: `usePostHog`. Import it from `@posthog/react`.
  - `ras-stack/posthog/server`: `createPostHogServerClient`, `shutdownPostHogServerClient`. Use `createManagedPostHogServerTelemetry`.
  - `ras-stack/preview/dokploy`: `DokployPreviewManager`, `previewHostname`. `dokployPreviewFromEnvironment` still returns the manager.
  - `ras-stack/realtime`: the browser helpers it re-exported. Import the remaining ones from `ras-stack/realtime/client`.
  - `ras-stack/realtime/client`: `connectRealtimeClient`, `openRealtimeSubscription`, `sameOriginWebSocketUrl`. Use the native Centrifuge client, `useConnectedRealtimeClient`, `useRealtimeSubscription`, or `createSameOriginRealtimeClient`.
  - `ras-stack/runtime`: `caddyRuntimeEnvironment`, `centrifugoEnvironment`, `superviseProcesses`, `runRealtimeDev`. Use `runRealtimeStack` and `ras realtime`.
  - `ras-stack/server`: `InfrastructureError`, `canonicalRedirect`, `createRpc`, `currentServerFunction`, `infrastructureDiagnostic`, `safeInfrastructureError`, `withServerFunction`. Use `canonicalHostMiddleware`, `createTanStackRpc`, and `serverFunctionIdentityMiddleware`.
  - `ras-stack/server`: `infrastructureFailure` and `healthResponse`'s `errorMessage` option. Nothing produced a classified failure any more, so pass the exposed `{ code, message }` from the `failure` callback directly; `databaseHealthFailure` still does this for database checks.
  - `ras-stack/tanstack/middleware`: `canonicalHostRequest`. Use `canonicalHostMiddleware`.
  - `ras-stack/tanstack/server`: `betterAuthHandlers` and the middleware re-exports. Import middleware from `ras-stack/tanstack/middleware`.
  - `ras-stack/uploads`: `uploadWithTus`, `tusResponse`, `tusResponseMessage`. Use `startTusUpload(createTusUpload(options))`.
  - The `report-preview-status.yml` reusable workflow. The Dokploy preview workflows report status themselves.

## 3.2.0

### Minor Changes

- 69b21d5: Add `ras-stack/database/libsql` with `openDrizzleLibsql`, which opens a `@libsql/client` database with the standard SQLite safety settings and optional Drizzle migrations. `@libsql/client` 0.18 or later is an optional peer dependency.
- 10271ee: Add `staleServerFunctionMiddleware` to `ras-stack/tanstack/middleware` and `chunkRecoveryScript` to the new `ras-stack/tanstack/client` entrypoint, so tabs opened before a deploy fail cleanly or reload instead of breaking silently.
- 65fc163: Merge `session_recording` overrides into the replay privacy defaults in `postHogBrowserOptions` and `PostHogIntegration`, so overriding one recording option no longer drops input masking or `.ph-no-capture` blocking.
- 9aaebc4: Add `publicOrigin` to `ras-stack/auth`, which resolves the address users reach the application at from the configured origins, a trusted forwarded origin, or the request.

## 3.1.1

### Patch Changes

- 49970ec: Accept OpenTelemetry log packages 0.222 and 0.223 so applications can install the current releases. Preserve 0.221 compatibility.

## 3.1.0

### Minor Changes

- 9109f84: Name server functions on RPC observer spans and metrics through `serverFunctionIdentityMiddleware`.

## 3.0.2

### Patch Changes

- 6304b25: Merge an already mergeable release pull request directly when GitHub refuses auto-merge.

## 3.0.1

### Patch Changes

- 12cafc7: Support Nodemailer 10 so applications can install patched SMTP dependencies. Preserve Nodemailer 9 compatibility.

## 3.0.0

### Major Changes

- e0490a1: Remove distributed application scaffolding, coverage declarations, the Query convenience wrapper and configuration exports. Install ras-stack-config for TypeScript/Oxlint presets, configure native QueryClient in the application, and test actual telemetry wiring. Replace generated policy synchronization with repository-owned files and ras changesets check.

## 2.0.2

### Patch Changes

- 7e521f5: Stop the PostHog ingest proxy forwarding the application's session cookie and bearer token to PostHog.

## 2.0.1

### Patch Changes

- 8e3482c: Rerun every approval-gated workflow for tokenless release pull requests.

## 2.0.0

### Major Changes

- 4674fd4: Tune shared defaults to how applications deploy: the Changesets policy targets private packages, the PostHog ingest proxy mounts at `/t` with segment-bound Vite routes, and half-configured provider credentials throw.
- 4674fd4: Add a `fetch-depth` input to the check workflow and remove the unused container-browser workflow, build-container action, and PostHog source-map action.

### Minor Changes

- 410d963: Add `AbortSignal` cancellation to TUS uploads, including resume discovery.
- 4674fd4: Add `standardAuthEmails`, `realtimeEnvironment`, `persistedRealtimeSecret`, and `loadPreviewAppSecrets`.
- ad9238d: Share import boundaries and validate changeset package names.
- 6425ecd: Add shared RPC telemetry, bounded realtime shutdown, and trusted preview build-secret forwarding.

## 1.1.1

### Patch Changes

- 2db6ba6: Pass sensitive image build inputs through BuildKit secret mounts.

## 1.1.0

### Minor Changes

- 72015a3: Add shared PostHog observability setup.

## 1.0.1

### Patch Changes

- 8c5c358: Fix reusable workflows to use valid v1 action references.

## 1.0.0

### Major Changes

- 8e3fad8: Publish the stable v1 workflow and package contract.

  Resolve reusable workflow actions from the running commit.

  Let consumers follow v1 without routine version-update pull requests.

## 0.47.13

### Patch Changes

- d015874: Rerun release checks so protected branches merge without a personal token.

## 0.47.12

### Patch Changes

- 2d14260: Merge protected release candidates after their dispatched validation succeeds.

## 0.47.11

### Patch Changes

- 9a5e079: Use the patched runtime binaries in development and deployment defaults.

## 0.47.10

### Patch Changes

- 6658ccc: Wait for protected release pull requests to merge before tagging.

## 0.47.9

### Patch Changes

- 5ab6a2e: Allow release-candidate pull requests to trigger their validation checks.

## 0.47.8

### Patch Changes

- aea0f7c: Trigger pull-request validation when protected branches require status checks.

## 0.47.7

### Patch Changes

- 41b00a9: Route validated release commits through pull requests before tagging protected branches.

## 0.47.6

### Patch Changes

- de7107c: Validate release commits before protected branch updates.

  Support root and nested version manifests.

  Keep generated Better Auth dependencies compatible.

## 0.47.5

### Patch Changes

- 7ca2076: Resolve pull-request authors before gating Dependabot preview deployments.

## 0.47.4

### Patch Changes

- Fail Dependabot preview deployments when required reviewers are not configured.

## 0.47.3

### Patch Changes

- cc37d8a: Require protected-environment approval before deploying Dependabot previews.

## 0.47.2

### Patch Changes

- 432c912: Pin the development runtime image to `runtime-v1.0.2`, which rebuilds Caddy
  and Centrifugo against `golang.org/x/crypto` v0.55.0 for GO-2026-6303.

## 0.47.1

### Patch Changes

- f0b2c01: Switch package licensing to MIT.

## 0.47.0

### Minor Changes

- fa32841: Compress proxied responses with zstd and gzip by default; pass `encode: false` to the Caddy proxy options to turn it off.

## 0.46.0

### Minor Changes

- da02d61: Add overrideable password-recovery defaults, auth email adapters, callback classification, safe redirects, and PostHog identity protections.

## 0.45.1

### Patch Changes

- 9b495a9: Preserve mutable nested account option types for Better Auth overrides.

## 0.45.0

### Minor Changes

- c12b415: Add secure, overrideable Better Auth account, provider, session, and rate-limit defaults.

## 0.44.0

### Minor Changes

- b7243d7: Allow `postHogIngestProxy` and `PostHogIntegration` to route through a custom ingest path instead of the hardcoded `/ingest`, since some ad-blocker lists block that literal path segment regardless of host.

## 0.43.0

### Minor Changes

- 9f118e6: Add prefixed Dokploy preview hostnames with optional Cloudflare-proxied DNS lifecycle.

## 0.42.1

### Patch Changes

- 89174a9: Generate Dokploy preview domains for applications running on the local server while preserving remote-server routing.

## 0.42.0

### Minor Changes

- 605c8f1: Support Dokploy-generated `sslip.io` preview domains and resolved preview URLs in environment templates.

## 0.41.1

### Patch Changes

- 1e9cc8a: Fix pre-publication validation for the packed create command.

## 0.41.0

### Minor Changes

- 5b9a417: Add the `create-ras-app` package so a production reference application can be generated with `pnpm create ras-app`. The wrapper calls the shared scaffold in-process, and both packages publish from the immutable release tag.

## 0.40.0

### Minor Changes

- 7cd121e: Add the `ras create` full-stack starter and production reference, and align supported peer floors with the APIs the starter uses.

## 0.39.5

### Patch Changes

- c9abae8: Use the shallow-safe setup action across shared workflows.

## 0.39.4

### Patch Changes

- 95e1db6: Use the shallow-safe dependency base check in the shared check workflow.

## 0.39.3

### Patch Changes

- c597d95: Accept current dependency branches in shallow CI checkouts.

## 0.39.2

### Patch Changes

- 0deaa5d: Add a client-transform-safe TanStack middleware entrypoint for canonical-host handling.

## 0.39.1

### Patch Changes

- 5c451fb: `canonicalRedirect` no longer redirects a request that arrived over the loopback interface. Centrifugo's connect proxy calls the application on `127.0.0.1`, which can never match the canonical host, so the middleware answered it with a 301. Go's HTTP client follows that redirect and turns the POST into a GET, which lands on the page shell and hands Centrifugo HTML to parse as JSON — surfacing in the browser as `{code: 100, message: "internal server error", temporary: true}` and retrying forever.

  Applications no longer need `/api/centrifugo/connect` in `pathsServedOnAnyHost`. Leaving it there is harmless.

## 0.39.0

### Minor Changes

- 59e1264: Remove the adoption policy. `ras policy check` and `ras policy sync` now only generate and verify the files that cannot inherit — the Changesets config, the Dependabot config, and the pnpm cooldown — and no longer govern which ras-stack version, Node version, pnpm version, or shared configuration a repository is on.

  `ras-stack/policy` drops the `adoptionDrift`, `adoptionSnapshotDrift`, and `syncAdoptionPolicy` exports. The `adoption` argument fails with the usage message rather than quietly running a repository sync in its place. An `adoption` block left in a `ras-stack.policy.json` is ignored rather than rejected, so upgrading does not break a repository that still declares one, but it no longer does anything and can be deleted.

  Choose the ras-stack version you want to ship. If it lacks something you use, the type checker and the failing import report it more precisely than a declared minimum.

## 0.38.3

### Patch Changes

- ee437ca: Advance the adoption baseline to 0.38.2 and point the shared workflows at that release. Repositories on an older line now report drift from `ras policy check adoption`, and `ras policy sync adoption` moves their package and workflow references forward.

## 0.38.2

### Patch Changes

- 8c1c8f4: `postgresRateLimitStore` now returns `resetAt` as a number. A `bigint` column arrives from Postgres.js as a string unless the client happens to configure a parser, so a store built on a plain `postgres()` client returned a string and callers comparing it against a timestamp got the wrong answer. The store converts its own columns rather than depending on how the connection was built.

## 0.38.1

### Patch Changes

- c025068: A release run that finds its branch has moved on now stands down instead of failing. Merging a second pull request while the first one's release is still queued is ordinary, and the run for the current head releases every pending changeset, so the earlier run has nothing left to do. It records `created=false` and a notice rather than a red build. A release that is genuinely stuck still fails loudly, because the existing tag-already-exists check is untouched.

## 0.38.0

### Minor Changes

- dd91690: Add `ras init`, which walks a repository to the adoption baseline the policy already enforces. It offers the policy selection and its generated files, the declared Node and pnpm versions, a `tsconfig.json` extending a shared preset, an `.oxlintrc.json`, a CI workflow pinned to the release that generated it, and a justfile. Every step is a separate question, an existing file needs its own answer before it is replaced, `--dry-run` reports the plan, and `--yes` accepts everything for a non-interactive run.
- a685a80: Add rate limiting for the routes an application writes, which Better Auth's own limiter does not reach. `createRateLimit` composes into the same `requireMutation` hook as the origin check, rejecting with `429` and `Retry-After`, `403` for a client it cannot identify, and a retryable `InfrastructureError` when the store is unavailable.

  Counters are shared rather than per-process so replicas enforce one budget between them: `postgresRateLimitStore` and `sqliteRateLimitStore` each increment in a single statement, and `memoryRateLimitStore` covers development. Applications own the table. `assertRateLimitStoreConformance` checks a store against the real database.

- 53c2306: Add conformance suites for three more mechanics that fail invisibly until production. `assertAuthSecretConformance` checks that the secret is long, random-looking, stable across calls, and overridden by `AUTH_SECRET`. `assertRealtimePublisherConformance` checks that a publisher bounds what it accepts and refuses work after `close()`. `assertSmtpConfigConformance` checks that half-configured SMTP is rejected rather than carried into a deployment.

## 0.37.0

### Minor Changes

- 578fdd5: Add `assertRealtimeTokenConformance` so a consumer can check the route that mints Centrifugo tokens against the shared secret. It verifies the token is HS256, binds the subject it was asked for, carries its claims, expires within a configurable maximum, and is signed with the secret Centrifugo shares.

## 0.36.2

### Patch Changes

- 67c36f1: Reduce container cache export time and reuse E2E layers in production builds.

## 0.36.1

### Patch Changes

- 4fd7454: Allow preview workflows to report status on pull requests.

## 0.36.0

### Minor Changes

- 60bfd8b: Add reusable actions and commands that publish, resolve, deploy, manage, and clean up immutable application previews without rebuilding source in Dokploy.

## 0.35.0

### Minor Changes

- 9e5b6d3: Add managed PostHog server analytics, exception, log, RPC, and shutdown telemetry.

## 0.34.1

### Patch Changes

- b53e216: Keep documentation version checks stable across generated releases.

## 0.34.0

### Minor Changes

- 7354d3a: Remove personal cross-repository fleet reporting from the public policy API.

## 0.33.0

### Minor Changes

- 1b209b3: Identify Better Auth users in PostHog and reset identity after sign-out.

## 0.32.0

### Minor Changes

- 7b46bb2: Use one `ras` command for assets, policy, preview status, and realtime development.

## 0.31.0

### Minor Changes

- b8088bd: Add composable PostHog browser, server, request-correlation, proxy, coverage, and conformance primitives.

## 0.30.1

### Patch Changes

- 15c8e84: Allow container-based development proxies to reach the realtime launcher through an explicit host binding.

## 0.30.0

### Minor Changes

- 130de62: Launch the pinned Centrifugo development container with explicit local configuration.

## 0.29.0

### Minor Changes

- 3558ea2: Report preview lifecycle status through a shared CLI and reusable workflow.

## 0.28.0

### Minor Changes

- 240b379: Compose the standard app, Centrifugo, and Caddy runtime with one lifecycle helper.

## 0.27.1

### Patch Changes

- eb6ac24: Support applications using better-sqlite3 13.

## 0.27.0

### Minor Changes

- afa18a3: Share safe GitHub check-run and pull-request comment state for application previews.

## 0.26.0

### Minor Changes

- 3c2c10c: Configure writable Caddy runtime directories so read-only containers can persist proxy state.

## 0.25.0

### Minor Changes

- 441912f: Support cancellable asynchronous realtime client creation in the React lifecycle adapter.

## 0.24.1

### Patch Changes

- 626a7c0: Keep Node-only auth secret modules outside the TanStack middleware entrypoint.

## 0.24.0

### Minor Changes

- 25ae6d1: Reject stale dependency branches before running shared JavaScript project checks.

## 0.23.0

### Minor Changes

- a34d0e2: Synchronize declared ras-stack, workflow, Node, pnpm, and Just adoption versions without downgrading newer references.

## 0.22.0

### Minor Changes

- db68279: Report adoption and toolchain drift across a declared repository fleet.

## 0.21.0

### Minor Changes

- 73e8cc5: Provide runner-neutral conformance assertions for real origin, health, SQLite, and dual-provider database compositions.

## 0.20.0

### Minor Changes

- 742144f: Share self-hosted process supervision, Centrifugo environment, and guarded Caddy proxy configuration.

## 0.19.0

### Minor Changes

- 9d0be64: Share secure trusted/fork preview image workflows and Dokploy application lifecycle mechanics.

## 0.18.0

### Minor Changes

- 17ba6d4: Share cached Playwright setup and production-container browser workflows with timing output.

## 0.17.0

### Minor Changes

- dc4f152: Declare, copy, and verify production server assets without shell copy chains.

## 0.16.0

### Minor Changes

- 3b74709: Separate client-safe infrastructure failures from private diagnostic causes.

## 0.15.0

### Minor Changes

- 79be211: Share browser-safe Better Auth failure classification and headless React action state.

## 0.14.0

### Minor Changes

- 5eef02b: Share optional React ownership hooks for realtime clients, subscriptions, and presence.

## 0.13.0

### Minor Changes

- 37d5313: Share keyed synchronous and asynchronous server singleton lifecycle across development reloads.

## 0.12.0

### Minor Changes

- 0984a35: Share native Drizzle PostgreSQL lifecycle and validated SQLite/PostgreSQL target selection.

## 0.11.0

### Minor Changes

- e85dc59: Share thin TanStack handlers for Better Auth, health checks, and canonical-host middleware.

## 0.10.0

### Minor Changes

- 5251a67: Share typed Drizzle SQLite lifecycle primitives while preserving native database access.

## 0.9.0

### Minor Changes

- fed41d4: Detect stale ras-stack and JavaScript toolchain references across repository manifests and workflows.

## 0.8.3

### Patch Changes

- db1b0bc: Test every published entrypoint through a clean package installation and browser bundle.

## 0.8.2

### Patch Changes

- 2c5330b: Embed TypeScript sources in published sourcemaps so consumer development servers can resolve them.

## 0.8.1

### Patch Changes

- 99159f6: Expose browser realtime helpers without loading the Node-only token signer entrypoint.

## 0.8.0

### Minor Changes

- de857bc: Add composable TypeScript runtime-role bases and opt-in Oxlint application and TanStack layers.

## 0.7.0

### Minor Changes

- 558b273: Add deterministic repository policy synchronization with committed-output drift checks and local overrides.

## 0.6.0

### Minor Changes

- 9f2800f: Add reusable JavaScript and browser check workflows around repository-owned commands.

## 0.5.0

### Minor Changes

- 6aa8a53: Add reusable Centrifugo client transport, subscription, recovery, and presence lifecycle helpers.

## 0.4.0

### Minor Changes

- 0aa50cf: Add optional TanStack Start RPC and Query integrations while preserving application-owned policy and configuration.

## 0.3.5

### Patch Changes

- 776e9bf: Target the repository explicitly when dispatching and monitoring npm publishing.

## 0.3.4

### Patch Changes

- fbed13e: Dispatch npm publishing through its top-level OIDC-trusted workflow.

## 0.3.3

### Patch Changes

- 6cea1a5: Expose release results from the reusable Changesets workflow to caller jobs.

## 0.3.2

### Patch Changes

- 247c9d4: Publish generated GitHub releases to npm through the OIDC-trusted workflow.

## 0.3.1

### Patch Changes

- 1f389e9: Adopt the shared Changesets release workflow and Just commands in ras-stack itself.
