import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

type Step = { name?: string; uses?: string; if?: string; with?: Record<string, string> }
type Workflow = {
  on: {
    workflow_call: {
      inputs: Record<string, { default?: string }>
      secrets?: Record<string, { required?: boolean }>
    }
  }
  jobs: Record<
    string,
    {
      environment?: string
      'runs-on'?: string
      'timeout-minutes'?: number
      steps?: Step[]
      with?: Record<string, string>
      secrets?: Record<string, string>
    }
  >
}

describe('Dokploy preview workflows', () => {
  it('lets deployment hooks use a runner matching the image architecture', async () => {
    const deploy = await workflow('deploy-dokploy-preview.yml')

    expect({
      defaultRunner: deploy.on.workflow_call.inputs.runner?.default,
      deploymentRunner: deploy.jobs.deploy?.['runs-on'],
    }).toEqual({
      defaultRunner: 'ubuntu-latest',
      deploymentRunner: '${{ inputs.runner }}',
    })
  })

  it('builds arm64 previews on a native runner with a bounded timeout', async () => {
    const build = (await workflow('build-preview-image.yml')).jobs.build

    expect({
      runner: build?.['runs-on'],
      timeout: build?.['timeout-minutes'],
      emulation: build?.steps?.find((candidate) => candidate.uses?.startsWith('docker/setup-qemu-action'))?.if,
    }).toEqual({
      runner: "${{ inputs.platform == 'linux/arm64' && 'ubuntu-24.04-arm' || 'ubuntu-latest' }}",
      timeout: 30,
      emulation: "inputs.platform != 'linux/amd64' && inputs.platform != 'linux/arm64'",
    })
  })

  it('forwards one target platform to trusted images and fork artifacts', async () => {
    const dokploy = await workflow('build-dokploy-preview.yml')
    const image = await workflow('build-preview-image.yml')

    expect({
      defaultPlatform: dokploy.on.workflow_call.inputs.platform?.default,
      forwardedPlatform: dokploy.jobs.build?.with?.platform,
      imageDefault: image.on.workflow_call.inputs.platform?.default,
      trustedPlatform: step(image, 'build', 'Build and publish trusted preview image').with?.platforms,
      forkPlatform: step(image, 'build', 'Build untrusted preview artifact').with?.platforms,
    }).toEqual({
      defaultPlatform: 'linux/amd64',
      forwardedPlatform: '${{ inputs.platform }}',
      imageDefault: 'linux/amd64',
      trustedPlatform: '${{ inputs.platform }}',
      forkPlatform: '${{ inputs.platform }}',
    })
  })

  it('forwards an optional build secret only to trusted preview builds', async () => {
    const dokploy = await workflow('build-dokploy-preview.yml')
    const image = await workflow('build-preview-image.yml')
    const trusted = step(image, 'build', 'Build and publish trusted preview image')
    const untrusted = step(image, 'build', 'Build untrusted preview artifact')

    expect({
      inputDefault: dokploy.on.workflow_call.inputs['build-secret-id']?.default,
      declaredSecret: dokploy.on.workflow_call.secrets?.['build-secret'],
      forwardedInput: dokploy.jobs.build?.with?.['build-secret-id'],
      forwardedSecret: dokploy.jobs.build?.secrets?.['build-secret'],
      imageSecret: image.on.workflow_call.secrets?.['build-secret'],
      trustedBuildSecret: trusted.with?.secrets,
      untrustedBuildSecret: untrusted.with?.secrets,
    }).toEqual({
      inputDefault: '',
      declaredSecret: expect.objectContaining({ required: false }),
      forwardedInput: '${{ inputs.build-secret-id }}',
      forwardedSecret: '${{ secrets.build-secret }}',
      imageSecret: expect.objectContaining({ required: false }),
      trustedBuildSecret: "${{ inputs.build-secret-id != '' && format('{0}={1}', inputs.build-secret-id, secrets.build-secret) || '' }}",
      untrustedBuildSecret: undefined,
    })
  })

  it('runs the jobs that hold the Dokploy key in the caller-named environment, and in none by default', async () => {
    const deploy = await workflow('deploy-dokploy-preview.yml')
    const prune = await workflow('prune-dokploy-previews.yml')

    expect({
      deployDefault: deploy.on.workflow_call.inputs['deploy-environment']?.default,
      pruneDefault: prune.on.workflow_call.inputs['deploy-environment']?.default,
      deployJob: deploy.jobs.deploy?.environment,
      pruneJob: prune.jobs.prune?.environment,
      deployKeyRequired: deploy.on.workflow_call.secrets?.DOKPLOY_API_KEY?.required,
      pruneKeyRequired: prune.on.workflow_call.secrets?.DOKPLOY_API_KEY?.required,
    }).toEqual({
      deployDefault: '',
      pruneDefault: '',
      deployJob: '${{ inputs.deploy-environment || null }}',
      pruneJob: '${{ inputs.deploy-environment || null }}',
      deployKeyRequired: false,
      pruneKeyRequired: false,
    })
  })
})

async function workflow(name: string) {
  return parse(await readFile(new URL(`../../../../.github/workflows/${name}`, import.meta.url), 'utf8')) as Workflow
}

function step(definition: Workflow, job: string, name: string) {
  const found = definition.jobs[job]?.steps?.find((candidate) => candidate.name === name)
  if (!found) throw new Error(`${job} is missing ${name}`)
  return found
}
