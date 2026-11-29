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

## CI results

From [GitHub Actions run 46307894398](https://github.com/tabindasandhu/snapshelf/actions/runs/46307894398).

| Tool                             | Result                              |
| -------------------------------- | ----------------------------------- |
| ESLint and type check            | Passed                              |
| Prettier                         | Passed                              |
| Gitleaks                         | No leaks found                      |
| CodeQL                           | Passed, 0 open alerts               |
| npm audit (shipped dependencies) | 0 vulnerabilities                   |
| npm audit (all dependencies)     | 52, as described above              |
| Snyk (optional)                  | Skipped, no `SNYK_TOKEN` configured |

The run warned that some actions target Node.js 20 and ran on Node.js 24.

## Known design limitation

CDK warns that a photo owner can reassign the `owner` field on their own record.
