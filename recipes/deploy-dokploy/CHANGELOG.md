# deploy-dokploy

## 3

`preview-deploy.yml` deletes a closed pull request's preview on `pull_request` `closed` instead of `pull_request_target`, which GitHub now blocks on public repositories by default, so every close run failed at startup and left its preview running.

Upgrade: in `.github/workflows/preview-deploy.yml`, replace `pull_request_target:` with `pull_request:`, and use a `ras-stack` release whose `deploy-dokploy-preview.yml` accepts it. A fork's closed preview now waits for `preview-prune.yml`.

## 2

`src/server/shutdown.ts` closes the app it finds on `globalThis` instead of importing `closeApp`, which bundled a second copy of the composition root into the Nitro plugin.

Upgrade: an application whose `app.ts` keys the instance under another `Symbol.for` name uses the same name in `src/server/shutdown.ts`.

## 1

Build TanStack Start as a Nitro Node server into a non-root arm64 image, deploy it to Dokploy from `main`, and give each pull request a preview.
