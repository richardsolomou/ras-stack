import { randomBytes } from 'node:crypto'
import { dokployPreviewFromEnvironment, pullRequestNumber } from './dokploy-preview.js'
import { requiredEnvironment } from './environment.js'

export async function runDokployPreviewCli(arguments_: string[], environment: NodeJS.ProcessEnv = process.env) {
  const command = arguments_[0]
  const { config, manager, applicationName } = dokployPreviewFromEnvironment(environment)

  if (command === 'deploy') {
    const prNumber = pullRequestNumber(requiredEnvironment(environment, 'PR_NUMBER'))
    await manager.deploy({
      prNumber,
      image: requiredEnvironment(environment, 'PREVIEW_IMAGE'),
      environment: ({ url }) => renderPreviewEnvironment(requiredEnvironment(environment, 'PREVIEW_ENVIRONMENT'), prNumber, url),
      ...(config.registry ? { registry: config.registry } : {}),
    })
    return
  }
  if (command === 'delete') {
    const prNumber = pullRequestNumber(requiredEnvironment(environment, 'PR_NUMBER'))
    const owner = applicationName(prNumber)
    console.log((await manager.delete(prNumber)) ? `Deleted ${owner}` : `No preview for pr-${prNumber}`)
    return
  }
  if (command === 'prune') {
    const open = new Set((environment.OPEN_PR_NUMBERS ?? '').split(/\s+/).filter(Boolean).map(pullRequestNumber))
    for (const prNumber of await manager.prune(open)) console.log(`Deleted ${applicationName(prNumber)}`)
    return
  }
  throw new Error('usage: ras preview dokploy <deploy|delete|prune>')
}

export function renderPreviewEnvironment(template: string, prNumber: string, previewUrl?: string) {
  if (template.includes('{{PREVIEW_URL}}') && !previewUrl) throw new Error('preview URL is required to render PREVIEW_ENVIRONMENT')
  return template
    .replaceAll('{{PR_NUMBER}}', pullRequestNumber(prNumber))
    .replaceAll('{{PREVIEW_URL}}', previewUrl ?? '')
    .replaceAll('{{RANDOM_HEX_32}}', () => randomBytes(32).toString('hex'))
}
