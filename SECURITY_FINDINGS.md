# Security findings

## Dependency scan (npm audit, 30 November 2026)

| Scope                                     | Result                               |
| ----------------------------------------- | ------------------------------------ |
| Shipped dependencies (`--omit=dev`)       | 0 vulnerabilities                    |
| All dependencies, including build tooling | 52: 4 critical, 38 high, 10 moderate |

The full-tree findings are in development dependencies, mainly transitive packages of
the AWS Amplify backend tooling (for example `handlebars`, `immutable`, `lodash`,
`zod`, `@graphql-tools/utils`). They run at build time and are not part of the browser
bundle. CI fails on high or critical findings in shipped dependencies and prints the
rest. They are accepted until Amplify releases updated packages. `npm audit fix --force`
was not used because it can install breaking versions.

## Other tools

Record results here after the first GitHub Actions run.

| Tool                                | Result         |
| ----------------------------------- | -------------- |
| ESLint                              | Passed locally |
| Prettier                            | Passed locally |
| Gitleaks                            | Not yet run    |
| CodeQL                              | Not yet run    |
| Snyk (optional, needs `SNYK_TOKEN`) | Not yet run    |

## Known design limitation

CDK warns that a photo owner can reassign the `owner` field on their own record.
