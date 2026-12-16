---
'ras-stack': patch
---

Pull the BuildKit and QEMU binfmt builder images from `mirror.gcr.io` instead of Docker Hub, which refuses anonymous pulls from GitHub-hosted runners. `publish-production-image`, `resolve-container-image`, and the Dokploy preview build workflow take `buildkit-image` (and the preview build `binfmt-image`) inputs to override the mirror.
