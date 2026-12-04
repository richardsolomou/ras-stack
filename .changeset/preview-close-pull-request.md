---
'ras-stack': patch
---

Delete a closed pull request's preview when the caller runs `deploy-dokploy-preview.yml` on `pull_request` `closed`, since GitHub now blocks `pull_request_target` on public repositories by default.
