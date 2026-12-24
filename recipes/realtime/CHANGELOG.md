# realtime

## 6

The runtime binaries image moves to `runtime-v1.0.13`, which builds Caddy with `github.com/go-chi/chi/v5` v5.5.0, because v5.4.0 in `runtime-v1.0.12` matches GO-2026-6824. Centrifugo is unchanged.

Upgrade: replace the `runtime-binaries` stage's `FROM` line in `Dockerfile` with `FROM ghcr.io/richardsolomou/ras-stack-runtime-binaries:runtime-v1.0.13@sha256:8535040eace718cd490b589484d0504e83f33f97facfeee42c7704ddf89d280f AS runtime-binaries`.

## 5

The runtime binaries image moves to `runtime-v1.0.12`, which builds Caddy with `github.com/grpc-ecosystem/grpc-gateway/v2` v2.29.0 and `github.com/go-chi/chi/v5` v5.4.0, because the versions linked into Caddy in `runtime-v1.0.11` have a critical-severity vulnerability (CVE-2026-37236) and a high-severity one (GHSA-rjr7-jggh-pgcp). Centrifugo is unchanged.

Upgrade: version 6 supersedes this pin (`runtime-v1.0.12`, digest `sha256:6677f21f940af8be7e499a19e5d6f9961788350d92d5e8ccdaaf56457b362050`), so apply version 6's `FROM` line instead.

## 4

The runtime binaries image moves to `runtime-v1.0.11`, which builds Caddy and Centrifugo with Go 1.26.12 and `golang.org/x/net` v0.64.0, because the Go 1.26.11 standard library and x/net v0.62.0 in `runtime-v1.0.10` have high-severity vulnerabilities (GO-2026-7037, GO-2026-7051, GO-2026-7052).

Upgrade: version 5 supersedes this pin (`runtime-v1.0.11`, digest `sha256:1837522b32fe695e2603ef608f6fa4d120d5167292b3087957641458c5ee90bc`), so apply version 5's `FROM` line instead.

## 3

The runtime binaries image moves to `runtime-v1.0.10`, which builds Caddy and Centrifugo with Go 1.26.11, because the Go 1.26.10 standard library in `runtime-v1.0.9` has high-severity vulnerabilities fixed in 1.26.11.

Upgrade: version 4 supersedes this pin (`runtime-v1.0.10`, digest `sha256:87f67169f1e3d99ee1729c2988e40e8d2e8b0460517d27f323d2d2fce9031d53`), so apply version 4's `FROM` line instead.

## 2

`createRealtime` takes the channel policy, `channelPolicy` in `src/server/realtimeChannels.ts`, which is now a starter: the recipe's tests use a policy of their own, so an application's channels no longer break them, and `serverChannels` and `canSubscribe` may be asynchronous. `publish` takes `{ coalesce: false }` for a publication a newer one must not replace, such as a typing ping, instead of a second publisher. The hook tests render with React's `createRoot` in happy-dom instead of the deprecated `react-test-renderer`.

Upgrade: export the application's rules as `channelPolicy: RealtimePolicy` from `src/server/realtimeChannels.ts` and pass it as `createRealtime`'s second argument in `src/server/app.ts`; a rule that read `app()` becomes a function of the services it needs, called there. Remove the policy assertions the application added to `src/server/realtime.test.ts` and keep them in `src/server/realtimeChannels.test.ts`. Replace a second `createRealtime` instance kept for publications that must not coalesce with `{ coalesce: false }`. Check that the Vitest `include` matches `src/**/*.test.tsx`, or the hook tests do not run.

## 1

Centrifugo publisher, tokens, client and React hooks, development command, and container supervisor.
