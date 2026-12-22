# Security Policy

## Supported versions

Only the latest commit on `main` and the live deployment at [signal-leaderboard.vercel.app](https://signal-leaderboard.vercel.app/) are supported.

## Reporting a vulnerability

Do not open a public issue for a security problem. Report it privately through [GitHub Security Advisories](https://github.com/Zohair3/signal-leaderboard/security/advisories/new).

Include, when available:

- A clear description of the issue and its impact
- Steps to reproduce or a proof of concept
- Affected route, file or dependency
- Suggested mitigation, if you have one

You should receive an acknowledgement through the advisory thread. Please avoid accessing or modifying data that does not belong to you and allow time for a fix before public disclosure.

## Scope

In scope:

- The Signal web application and its client-side routes
- Build scripts and generated deployment configuration
- Data or content integrity issues that could mislead users about scores, sources or security

Out of scope:

- Issues in third-party benchmark sources, model providers or links to external sites
- Reports that require a compromised browser, extension or local machine
- Automated scanner output without a reproducible impact

## Secrets and environment

The repository contains no production secrets. Builds require no environment variables. Vercel Analytics and Speed Insights are first-party packages that activate on Vercel. Never commit tokens, `.env` files, credentials or local capture data. See `CONTRIBUTING.md` for the data contribution rules.
