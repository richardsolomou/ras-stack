---
'ras-stack': minor
---

The Changesets release workflow takes an `environment` input. Its release job runs in that GitHub environment, so `CHANGESETS_TOKEN` can be a secret of an environment that only the default branch reaches.
