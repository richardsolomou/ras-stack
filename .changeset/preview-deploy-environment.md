---
'ras-stack': minor
---

The Dokploy preview deploy and prune workflows take a `deploy-environment` input. Their Dokploy job runs in that GitHub environment, so `DOKPLOY_API_KEY` can be a secret of an environment that only the default branch reaches, and they no longer require the key as a passed secret.
