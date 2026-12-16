import { readdir, readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const buildkitMirror = 'mirror.gcr.io/moby/buildkit:buildx-stable-1'
const binfmtMirror = 'mirror.gcr.io/tonistiigi/binfmt:latest'

type Step = { uses?: string; with?: Record<string, string> }
type Definition = {
  inputs?: Record<string, { default?: string }>
  on?: { workflow_call?: { inputs?: Record<string, { default?: string }> } }
  runs?: { steps?: Step[] }
  jobs?: Record<string, { steps?: Step[]; with?: Record<string, string> }>
}

const root = new URL('../../../', import.meta.url)

describe('builder images', () => {
  // Docker Hub refuses anonymous pulls from GitHub-hosted runners, so every builder image comes from Google's Docker Hub mirror.
  it('pulls BuildKit and binfmt from the Docker Hub mirror wherever a builder starts', async () => {
    const builders = (await definitions()).flatMap(({ path, contents }) =>
      steps(contents)
        .filter((step) => /^docker\/setup-(buildx|qemu)-action@/.test(step.uses ?? ''))
        .map((step) => ({
          path,
          action: step.uses!.split('@')[0],
          image: step.uses!.startsWith('docker/setup-buildx-action@') ? step.with?.['driver-opts'] : step.with?.image,
        })),
    )

    expect(builders).toEqual([
      { path: '.github/workflows/build-preview-image.yml', action: 'docker/setup-qemu-action', image: '${{ inputs.binfmt-image }}' },
      {
        path: '.github/workflows/build-preview-image.yml',
        action: 'docker/setup-buildx-action',
        image: 'image=${{ inputs.buildkit-image }}',
      },
      { path: '.github/workflows/ci.yml', action: 'docker/setup-buildx-action', image: `image=${buildkitMirror}` },
      { path: '.github/workflows/publish-runtime-binaries.yml', action: 'docker/setup-buildx-action', image: `image=${buildkitMirror}` },
      {
        path: 'actions/publish-production-image/action.yml',
        action: 'docker/setup-buildx-action',
        image: 'image=${{ inputs.buildkit-image }}',
      },
      {
        path: 'actions/resolve-container-image/action.yml',
        action: 'docker/setup-buildx-action',
        image: 'image=${{ inputs.buildkit-image }}',
      },
    ])
  })

  it('defaults every overridable builder image to the mirror and forwards preview overrides', async () => {
    const preview = await definition('.github/workflows/build-dokploy-preview.yml')
    const image = await definition('.github/workflows/build-preview-image.yml')
    const production = await definition('actions/publish-production-image/action.yml')
    const resolve = await definition('actions/resolve-container-image/action.yml')

    expect({
      previewBuildkit: preview.on?.workflow_call?.inputs?.['buildkit-image']?.default,
      previewBinfmt: preview.on?.workflow_call?.inputs?.['binfmt-image']?.default,
      forwardedBuildkit: preview.jobs?.build?.with?.['buildkit-image'],
      forwardedBinfmt: preview.jobs?.build?.with?.['binfmt-image'],
      imageBuildkit: image.on?.workflow_call?.inputs?.['buildkit-image']?.default,
      imageBinfmt: image.on?.workflow_call?.inputs?.['binfmt-image']?.default,
      productionBuildkit: production.inputs?.['buildkit-image']?.default,
      resolveBuildkit: resolve.inputs?.['buildkit-image']?.default,
    }).toEqual({
      previewBuildkit: buildkitMirror,
      previewBinfmt: binfmtMirror,
      forwardedBuildkit: '${{ inputs.buildkit-image }}',
      forwardedBinfmt: '${{ inputs.binfmt-image }}',
      imageBuildkit: buildkitMirror,
      imageBinfmt: binfmtMirror,
      productionBuildkit: buildkitMirror,
      resolveBuildkit: buildkitMirror,
    })
  })
})

async function definitions() {
  const workflows = (await readdir(new URL('.github/workflows/', root)))
    .filter((file) => file.endsWith('.yml'))
    .map((file) => `.github/workflows/${file}`)
  const actions = (await readdir(new URL('actions/', root))).map((action) => `actions/${action}/action.yml`)
  const paths = [...workflows, ...actions].toSorted()
  return Promise.all(paths.map(async (path) => ({ path, contents: await definition(path) })))
}

async function definition(path: string) {
  return parse(await readFile(new URL(path, root), 'utf8')) as Definition
}

function steps(contents: Definition) {
  return [...(contents.runs?.steps ?? []), ...Object.values(contents.jobs ?? {}).flatMap((job) => job.steps ?? [])]
}
