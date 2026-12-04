# ci

## 2

Exempt `hog`, PostHog's command line, from Dependabot's cooldown with the other PostHog packages, so its updates land with the PostHog packages that depend on it.

Upgrade: add `- hog` after `'@posthog/*'` under `cooldown.exclude` in `.github/dependabot.yml`.

## 1

A check workflow on the shared `check-js.yml`, and a Dependabot policy that groups minor and patch updates behind a seven-day cooldown.
