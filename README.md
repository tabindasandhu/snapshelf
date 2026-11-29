# Snapshelf

A serverless photo-sharing app built with React and AWS Amplify Gen 2.

| Requirement                                 | Where                                               |
| ------------------------------------------- | --------------------------------------------------- |
| Google sign-in                              | `amplify/auth/resource.ts`                          |
| Groups and Post Confirmation trigger        | `amplify/auth/`                                     |
| REST API (`/stats`, `/photos` need Cognito) | `amplify/backend.ts`, `amplify/functions/rest-api/` |
| GraphQL API (AppSync)                       | `amplify/data/resource.ts`                          |
| S3 storage                                  | `amplify/storage/resource.ts`                       |
| CI/CD                                       | `amplify.yml`                                       |
| Pipeline checks                             | `.github/workflows/ci.yml`                          |
| Monitoring                                  | `amplify/backend.ts`                                |

See [architecture](docs/architecture.md) and [security findings](SECURITY_FINDINGS.md).

## Setup

### 1. Google credentials

In Google Cloud Console, configure the OAuth consent screen and create an OAuth client
of type "Web application". Then store both values (each command prompts for the value):

```bash
npx ampx sandbox secret set GOOGLE_CLIENT_ID
```

```bash
npx ampx sandbox secret set GOOGLE_CLIENT_SECRET
```

### 2. Local sandbox

```bash
npx ampx sandbox --once
```

In `amplify_outputs.json`, find `auth.oauth.domain`. Add
`https://<that domain>/oauth2/idpresponse` as an authorised redirect URI in the Google
client. Then run `npm run dev` and open http://localhost:5173.

### 3. Hosting and CI/CD

1. Push this folder to a GitHub repository (`main` branch). CodeQL needs a public
   repository unless GitHub code security is enabled.
2. In the Amplify console choose "Create new app", pick GitHub, the repository and `main`.
3. Under Hosting > Secrets, add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. Deploy. The backend gets a new Cognito domain, so add its `/oauth2/idpresponse`
   address to the Google client too (shown in the build's `amplify_outputs.json` or
   under Cognito > Domain).

### 4. Test and capture evidence

- Sign in with a new Google account; the header should show `Users`.
- To make an admin, add the user to `Admins` in the Cognito console, then sign in again.
- Upload a photo, load stats, and delete another user's photo as an admin.
- `/health` is public; `/stats` without a token returns 401.
- CloudWatch: open `SnapshelfDashboard` and the Lambda log groups.
- To show an alarm firing (name is on the CloudWatch Alarms page):

```bash
aws cloudwatch set-alarm-state --alarm-name "<name>" --state-value ALARM --state-reason "Demo"
```

This sets the state manually; say so in the submission.

### Cleanup after grading

```bash
npx ampx sandbox delete
```

Delete the hosted app from the Amplify console.
