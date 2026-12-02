---
'ras-stack': patch
---

Retry the pnpm download in `setup-js` once when the npm registry stops responding partway, after a minute instead of five.
