# Architecture

```mermaid
flowchart LR
  User([User browser])
  Google[Google OAuth]
  GitHub[GitHub repo]
  Actions[GitHub Actions checks]

  subgraph AWS
    Hosting[Amplify Hosting]
    Cognito[Cognito User Pool]
    Identity[Cognito Identity Pool]
    Trigger[Post Confirmation Lambda]
    AppSync[AppSync GraphQL]
    DDB[(DynamoDB)]
    APIGW[API Gateway REST]
    ApiFn[REST API Lambda]
    S3[(S3 photo bucket)]
    CW[CloudWatch logs, dashboard, alarms]
  end

  GitHub -->|push to main| Hosting
  GitHub -->|push or PR| Actions
  Hosting -->|serves React app| User
  User -->|sign in| Cognito
  Cognito <-->|federation| Google
  Cognito -->|new user| Trigger
  Trigger -->|add to Users group| Cognito
  User -->|exchange token| Identity
  User -->|upload and view with IAM credentials| S3
  User -->|JWT| AppSync --> DDB
  User -->|JWT| APIGW --> ApiFn -->|list and delete| S3
  Trigger -.-> CW
  ApiFn -.-> CW
  APIGW -.-> CW
  AppSync -.-> CW
```
