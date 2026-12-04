import { appendFileSync } from 'node:fs'
import { BlockList, isIP } from 'node:net'
import { CloudflarePreviewDns } from './cloudflare.js'
import { optionalEnvironment, requiredEnvironment } from './environment.js'

export type DokployApplication = { applicationId: string; name: string; serverId?: string | null }

export function dokployPreviewFromEnvironment(environment: NodeJS.ProcessEnv = process.env) {
  const githubOutput = optionalEnvironment(environment, 'GITHUB_OUTPUT')
  const username = optionalEnvironment(environment, 'PREVIEW_REGISTRY_USERNAME')
  const password = optionalEnvironment(environment, 'PREVIEW_REGISTRY_PASSWORD')
  if (Boolean(username) !== Boolean(password)) throw new Error('preview registry username and password must be configured together')
  const port = Number(requiredEnvironment(environment, 'PREVIEW_PORT'))
  if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('PREVIEW_PORT must be a valid port')
  const applicationPrefix = previewSlug(requiredEnvironment(environment, 'PREVIEW_APPLICATION_PREFIX'), 'PREVIEW_APPLICATION_PREFIX')
  const domain = optionalEnvironment(environment, 'PREVIEW_DOMAIN')
  const subdomainPrefix = previewSlug(optionalEnvironment(environment, 'PREVIEW_SUBDOMAIN_PREFIX') ?? 'pr', 'PREVIEW_SUBDOMAIN_PREFIX')
  if (domain) previewHostname(`${subdomainPrefix}-1.${domain}`)
  const config = {
    url: requiredEnvironment(environment, 'DOKPLOY_URL'),
    apiKey: requiredEnvironment(environment, 'DOKPLOY_API_KEY'),
    environmentId: requiredEnvironment(environment, 'DOKPLOY_ENVIRONMENT_ID'),
    applicationPrefix,
    domain,
    subdomainPrefix,
    port,
    healthPath: optionalEnvironment(environment, 'PREVIEW_HEALTH_PATH'),
    ...(username && password ? { registry: { username, password } } : {}),
  }
  const client = new DokployClient(config)
  const applicationName = (prNumber: string) => `${applicationPrefix}-pr-${prNumber}`
  const hostname = domain ? (prNumber: string) => `${subdomainPrefix}-${prNumber}.${domain}` : undefined
  const dns = cloudflarePreviewDnsFromEnvironment(environment, Boolean(hostname))
  return {
    config,
    applicationName,
    hostname,
    manager: new DokployPreviewManager({
      client,
      applicationName,
      ...(hostname ? { hostname } : {}),
      ...(dns ? { dns } : {}),
      port,
      ...(config.healthPath ? { healthPath: config.healthPath } : {}),
      ...(githubOutput ? { onResolved: ({ url }: { url: string }) => appendFileSync(githubOutput, `preview-url=${url}\n`) } : {}),
    }),
  }
}

function cloudflarePreviewDnsFromEnvironment(environment: NodeJS.ProcessEnv, customDomain: boolean) {
  const apiToken = optionalEnvironment(environment, 'CLOUDFLARE_API_TOKEN')
  const zoneId = optionalEnvironment(environment, 'CLOUDFLARE_ZONE_ID')
  if (Boolean(apiToken) !== Boolean(zoneId)) throw new Error('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID must be configured together')
  if (!apiToken || !zoneId) return undefined
  if (!customDomain) throw new Error('Cloudflare preview DNS requires PREVIEW_DOMAIN')
  return new CloudflarePreviewDns({ apiToken, zoneId })
}

export type DokployClientOptions = {
  url: string
  apiKey: string
  environmentId: string
  fetch?: typeof fetch
  log?: (message: string) => void
}

export class DokployClient {
  private readonly request: typeof fetch
  private readonly log: (message: string) => void

  constructor(private readonly options: DokployClientOptions) {
    this.request = options.fetch ?? fetch
    this.log = options.log ?? console.log
  }

  get environmentId() {
    return this.options.environmentId
  }

  async api<T = unknown>(
    procedure: string,
    options: { query?: Record<string, string>; body?: unknown; signal?: AbortSignal } = {},
  ): Promise<T> {
    const url = new URL(`${this.options.url.replace(/\/$/, '')}/api/${procedure}`)
    for (const [key, value] of Object.entries(options.query ?? {})) url.searchParams.set(key, value)
    this.log(`→ ${procedure}`)
    const response = await this.request(url, {
      method: options.body === undefined ? 'GET' : 'POST',
      headers: {
        'x-api-key': this.options.apiKey,
        ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(options.signal ? { signal: options.signal } : {}),
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    })
    const text = await response.text()
    if (!response.ok) throw new Error(`${procedure} failed with ${response.status}: ${text.slice(0, 500)}`)
    if (!text) return undefined as T
    try {
      return JSON.parse(text) as T
    } catch {
      throw new Error(`${procedure} returned ${response.status} with a non-JSON body: ${text.slice(0, 200)}`)
    }
  }

  async applications() {
    const environment = await this.api<{ applications?: DokployApplication[] } | undefined>('environment.one', {
      query: { environmentId: this.options.environmentId },
    })
    if (!environment) throw new Error('environment.one returned an empty response')
    return environment.applications ?? []
  }

  async application(name: string) {
    return (await this.applications()).find((application) => application.name === name)
  }

  async generatedDomain(appName: string, serverId?: string, existing: string[] = []) {
    const publicIp = await this.publicIp(serverId)
    const current = existing.find((host) => isCurrentGeneratedPreviewHostname(host, appName, publicIp))
    if (current) return current
    const generated = await this.api('domain.generateDomain', {
      body: { appName, ...(serverId ? { serverId } : {}) },
    })
    if (typeof generated !== 'string') throw new Error('domain.generateDomain returned an invalid hostname')
    return generatedPreviewHostname(generated, publicIp, appName)
  }

  async publicIp(serverId?: string) {
    const serverIp = serverId
      ? await this.api('domain.canGenerateTraefikMeDomains', { query: { serverId } })
      : await this.api('settings.getIp')
    return previewServerIp(serverIp)
  }
}

export type DokployPreviewOptions = {
  client: DokployClient
  applicationName: (prNumber: string) => string
  hostname?: (prNumber: string) => string
  /** Keeps a DNS record per custom hostname, owned by the preview's application name. */
  dns?: Pick<CloudflarePreviewDns, 'upsert' | 'delete'>
  port: number
  healthPath?: string
  deploymentTimeoutMs?: number
  healthTimeoutMs?: number
  pollIntervalMs?: number
  fetch?: typeof fetch
  sleep?: (milliseconds: number) => Promise<void>
  now?: () => number
  log?: (message: string) => void
  onResolved?: (context: { host: string; url: string }) => void | Promise<void>
}

export type DeployPreviewOptions = {
  prNumber: string
  image: string
  environment: string | ((context: { host: string; url: string }) => string)
  registry?: { username: string; password: string }
  configure?: (context: {
    applicationId: string
    client: DokployClient
    host: string
    url: string
    serverId?: string
  }) => void | Promise<void>
}

export class DokployPreviewManager {
  private readonly request: typeof fetch
  private readonly pause: (milliseconds: number) => Promise<void>
  private readonly log: (message: string) => void
  private readonly now: () => number

  constructor(private readonly options: DokployPreviewOptions) {
    this.request = options.fetch ?? fetch
    this.pause = options.sleep ?? ((milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)))
    this.log = options.log ?? console.log
    this.now = options.now ?? Date.now
  }

  async deploy(options: DeployPreviewOptions) {
    const prNumber = pullRequestNumber(options.prNumber)
    const name = this.options.applicationName(prNumber)
    let application = await this.options.client.application(name)
    if (!application) {
      await this.options.client.api('application.create', {
        body: { name, appName: name, environmentId: this.options.client.environmentId },
      })
      application = await this.options.client.application(name)
      if (!application) throw new Error(`Dokploy did not report ${name} after creating it`)
    }
    const applicationId = application.applicationId
    const details = await this.options.client.api<
      { domains?: { domainId?: string; host: string }[]; serverId?: string | null } | undefined
    >('application.one', { query: { applicationId } })
    const generated = !this.options.hostname
    const managedDomains = details?.domains?.filter((domain) => isGeneratedPreviewHostname(domain.host, generatedPreviewName)) ?? []
    const host = previewHostname(
      this.options.hostname
        ? this.options.hostname(prNumber)
        : await this.options.client.generatedDomain(
            generatedPreviewName,
            details?.serverId ?? application.serverId ?? undefined,
            managedDomains.map((domain) => domain.host),
          ),
    )
    const url = `${generated ? 'http' : 'https'}://${host}`
    if (!details?.domains?.some((domain) => domain.host === host)) {
      await this.options.client.api('domain.create', {
        body: {
          applicationId,
          host,
          path: '/',
          port: this.options.port,
          https: !generated,
          certificateType: generated ? 'none' : 'letsencrypt',
          domainType: 'application',
        },
      })
    }
    await this.options.onResolved?.({ host, url })
    const serverId = details?.serverId || application.serverId || undefined
    if (this.options.dns && !generated) {
      await this.options.dns.upsert({ hostname: host, originIp: await this.options.client.publicIp(serverId), owner: name })
    }
    await options.configure?.({
      applicationId,
      client: this.options.client,
      host,
      url,
      ...(serverId ? { serverId } : {}),
    })
    await this.options.client.api('application.saveDockerProvider', {
      body: {
        applicationId,
        dockerImage: options.image,
        username: options.registry?.username ?? null,
        password: options.registry?.password ?? null,
        registryUrl: options.registry ? options.image.split('/')[0] : null,
      },
    })
    await this.options.client.api('application.saveEnvironment', {
      body: {
        applicationId,
        env: typeof options.environment === 'function' ? options.environment({ host, url }) : options.environment,
        buildArgs: null,
        buildSecrets: null,
        createEnvFile: false,
      },
    })
    await this.options.client.api('application.deploy', { body: { applicationId } })
    await this.waitForDeployment(applicationId)
    await this.waitForHealth(new URL(this.options.healthPath ?? '/api/health', url).toString())
    for (const domain of managedDomains.filter((candidate) => candidate.host !== host)) {
      if (!domain.domainId) throw new Error(`Dokploy did not report an ID for generated domain ${domain.host}`)
      // oxlint-disable-next-line no-await-in-loop
      await this.options.client.api('domain.delete', { body: { domainId: domain.domainId } })
    }
    this.log(`Preview ready at ${url}`)
    return { applicationId, host, url }
  }

  async delete(prNumber: string, beforeDelete?: (application: DokployApplication | undefined) => void | Promise<void>) {
    const number = pullRequestNumber(prNumber)
    const name = this.options.applicationName(number)
    const application = await this.options.client.application(name)
    await beforeDelete?.(application)
    await this.deleteDns(number)
    if (!application) return false
    await this.options.client.api('application.delete', { body: { applicationId: application.applicationId } })
    return true
  }

  async prune(
    openPullRequests: ReadonlySet<string>,
    beforeDelete?: (prNumber: string, application: DokployApplication) => void | Promise<void>,
  ) {
    const deleted: string[] = []
    for (const application of await this.options.client.applications()) {
      const prNumber = previewApplicationPrNumber(application.name, this.options.applicationName)
      if (!prNumber || openPullRequests.has(prNumber)) continue
      // Dokploy mutations are intentionally ordered to avoid overwhelming one environment.
      // oxlint-disable-next-line no-await-in-loop
      await beforeDelete?.(prNumber, application)
      // oxlint-disable-next-line no-await-in-loop
      await this.deleteDns(prNumber)
      // oxlint-disable-next-line no-await-in-loop
      await this.options.client.api('application.delete', { body: { applicationId: application.applicationId } })
      deleted.push(prNumber)
    }
    return deleted
  }

  private async deleteDns(prNumber: string) {
    if (!this.options.dns || !this.options.hostname) return
    await this.options.dns.delete({ hostname: this.options.hostname(prNumber), owner: this.options.applicationName(prNumber) })
  }

  private async waitForDeployment(applicationId: string) {
    const deadline = this.now() + (this.options.deploymentTimeoutMs ?? 600_000)
    while (this.now() < deadline) {
      // Polling is intentionally sequential; each response determines whether another request is needed.
      // oxlint-disable-next-line no-await-in-loop
      await this.pause(this.options.pollIntervalMs ?? 5_000)
      let applicationStatus: string
      try {
        // oxlint-disable-next-line no-await-in-loop
        const details = await this.options.client.api<{ applicationStatus: string }>('application.one', {
          query: { applicationId },
          signal: AbortSignal.timeout(Math.max(1, deadline - this.now())),
        })
        applicationStatus = details.applicationStatus
      } catch (error) {
        if (error instanceof DOMException && error.name === 'TimeoutError') break
        throw error
      }
      if (applicationStatus === 'done') return
      if (applicationStatus === 'error') throw new Error('Dokploy reported a failed deployment')
    }
    throw new Error('Timed out waiting for the Dokploy deployment to finish')
  }

  private async waitForHealth(url: string) {
    const deadline = this.now() + (this.options.healthTimeoutMs ?? 300_000)
    let lastFailure = 'no response'
    while (this.now() < deadline) {
      try {
        // oxlint-disable-next-line no-await-in-loop
        const response = await this.request(url, { signal: AbortSignal.timeout(Math.max(1, deadline - this.now())) })
        if (response.status === 200) return
        lastFailure = `status ${response.status}`
      } catch (error) {
        lastFailure = error instanceof Error ? error.message : String(error)
      }
      // oxlint-disable-next-line no-await-in-loop
      await this.pause(this.options.pollIntervalMs ?? 5_000)
    }
    throw new Error(`Timed out waiting for ${url} (${lastFailure})`)
  }
}

export function pullRequestNumber(value: string) {
  if (!/^\d+$/.test(value)) throw new Error('pull request number must contain only digits')
  return value
}

export function previewSlug(value: string, name: string) {
  if (!/^[a-z\d](?:[a-z\d-]*[a-z\d])?$/.test(value)) throw new Error(`${name} must be a slug`)
  return value
}

export function previewHostname(value: string) {
  const parsed = new URL(`https://${value}`)
  if (parsed.hostname !== value || parsed.port || parsed.username || parsed.password || parsed.pathname !== '/') {
    throw new Error('preview hostname must be a bare hostname')
  }
  return value
}

function generatedPreviewHostname(value: string, serverIp: string, appName: string) {
  const host = previewHostname(value)
  if (!isCurrentGeneratedPreviewHostname(host, appName, serverIp))
    throw new Error('domain.generateDomain did not return an sslip.io hostname for the Dokploy server')
  return host
}

function isGeneratedPreviewHostname(host: string, appName: string) {
  return new RegExp(`^${regularExpressionLiteral(appName.slice(0, 40))}-[a-f\\d]{6}-[a-f\\d-]+\\.sslip\\.io$`).test(host)
}

function isCurrentGeneratedPreviewHostname(host: string, appName: string, serverIp: string) {
  return new RegExp(
    `^${regularExpressionLiteral(appName.slice(0, 40))}-[a-f\\d]{6}-${regularExpressionLiteral(encodedIp(serverIp))}\\.sslip\\.io$`,
  ).test(host)
}

function regularExpressionLiteral(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function encodedIp(address: string) {
  return address.replaceAll('.', '-').replaceAll(':', '-')
}

const generatedPreviewName = 'ras-preview'

const blockedPreviewAddresses = new BlockList()
for (const [address, prefix, family] of [
  ['0.0.0.0', 8, 'ipv4'],
  ['10.0.0.0', 8, 'ipv4'],
  ['100.64.0.0', 10, 'ipv4'],
  ['127.0.0.0', 8, 'ipv4'],
  ['169.254.0.0', 16, 'ipv4'],
  ['172.16.0.0', 12, 'ipv4'],
  ['192.0.0.0', 24, 'ipv4'],
  ['192.0.2.0', 24, 'ipv4'],
  ['192.88.99.0', 24, 'ipv4'],
  ['192.168.0.0', 16, 'ipv4'],
  ['198.18.0.0', 15, 'ipv4'],
  ['198.51.100.0', 24, 'ipv4'],
  ['203.0.113.0', 24, 'ipv4'],
  ['224.0.0.0', 4, 'ipv4'],
  ['240.0.0.0', 4, 'ipv4'],
  ['::', 128, 'ipv6'],
  ['::1', 128, 'ipv6'],
  ['64:ff9b:1::', 48, 'ipv6'],
  ['100::', 64, 'ipv6'],
  ['100:0:0:1::', 64, 'ipv6'],
  ['2001::', 23, 'ipv6'],
  ['2001:db8::', 32, 'ipv6'],
  ['2002::', 16, 'ipv6'],
  ['3fff::', 20, 'ipv6'],
  ['5f00::', 16, 'ipv6'],
  ['fc00::', 7, 'ipv6'],
  ['fe80::', 10, 'ipv6'],
  ['ff00::', 8, 'ipv6'],
] as const) {
  blockedPreviewAddresses.addSubnet(address, prefix, family)
}

function previewServerIp(value: unknown) {
  if (typeof value !== 'string') throw new Error('Dokploy requires a public server IP before it can generate preview domains')
  const address = value.trim().toLowerCase()
  const version = isIP(address)
  const family = version === 4 ? 'ipv4' : version === 6 ? 'ipv6' : undefined
  if (!family || address.startsWith('::ffff:') || blockedPreviewAddresses.check(address, family)) {
    throw new Error('Dokploy requires a public server IP before it can generate preview domains')
  }
  return address
}

function previewApplicationPrNumber(name: string, applicationName: (prNumber: string) => string) {
  const prNumber = name.match(/(\d+)$/)?.[1]
  return prNumber && applicationName(prNumber) === name ? prNumber : undefined
}

// Deploy scripts receive product secrets as one JSON object; an unknown key is a mistake, not a passthrough.
export function loadPreviewAppSecrets(
  allowed: Iterable<string>,
  source: NodeJS.ProcessEnv = process.env,
  target: NodeJS.ProcessEnv = process.env,
) {
  const serialized = source.PREVIEW_APP_SECRETS?.trim()
  if (!serialized) return
  const parsed: unknown = JSON.parse(serialized)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('PREVIEW_APP_SECRETS must be a JSON object')
  const names = new Set(allowed)
  for (const [name, value] of Object.entries(parsed)) {
    if (!names.has(name)) throw new Error(`PREVIEW_APP_SECRETS contains unsupported key ${name}`)
    if (typeof value !== 'string') throw new Error(`PREVIEW_APP_SECRETS.${name} must be a string`)
    target[name] = value
  }
}
