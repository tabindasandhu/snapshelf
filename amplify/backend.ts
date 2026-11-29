import { defineBackend } from '@aws-amplify/backend';
import { Duration, Stack } from 'aws-cdk-lib';
import {
  AuthorizationType,
  CognitoUserPoolsAuthorizer,
  Cors,
  LambdaIntegration,
  ResponseType,
  RestApi,
} from 'aws-cdk-lib/aws-apigateway';
import { Alarm, Dashboard, GraphWidget, Metric } from 'aws-cdk-lib/aws-cloudwatch';
import { CfnIdentityPoolRoleAttachment } from 'aws-cdk-lib/aws-cognito';
import { auth } from './auth/resource';
import { postConfirmation } from './auth/post-confirmation/resource';
import { data } from './data/resource';
import { restApi } from './functions/rest-api/resource';
import { storage } from './storage/resource';

const backend = defineBackend({ auth, data, storage, restApi, postConfirmation });

// Group roles would bypass per-user S3 rules
const attachments = backend.auth.stack.node
  .findAll()
  .filter((c) => c instanceof CfnIdentityPoolRoleAttachment);
if (attachments.length === 0) throw new Error('Role attachment not found');
attachments.forEach((c) => c.addPropertyDeletionOverride('RoleMappings'));

// REST API: Lambda needs the bucket
const apiLambda = backend.restApi.resources.lambda;
const bucket = backend.storage.resources.bucket;
const apiStack = Stack.of(apiLambda);

backend.restApi.addEnvironment('BUCKET_NAME', bucket.bucketName);
bucket.grantRead(apiLambda, 'photos/*');
bucket.grantDelete(apiLambda, 'photos/*');

const api = new RestApi(apiStack, 'SnapshelfRestApi', {
  restApiName: 'snapshelf-rest',
  deployOptions: {
    stageName: 'prod',
    throttlingRateLimit: 10,
    throttlingBurstLimit: 20,
  },
  defaultCorsPreflightOptions: {
    allowOrigins: Cors.ALL_ORIGINS,
    allowMethods: ['GET', 'DELETE', 'OPTIONS'],
    allowHeaders: Cors.DEFAULT_HEADERS,
  },
});
// Let browsers read rejected requests
api.addGatewayResponse('Default4xx', {
  type: ResponseType.DEFAULT_4XX,
  responseHeaders: { 'Access-Control-Allow-Origin': "'*'" },
});

const integration = new LambdaIntegration(apiLambda);
const authorizer = new CognitoUserPoolsAuthorizer(apiStack, 'CognitoAuthorizer', {
  cognitoUserPools: [backend.auth.resources.userPool],
});
const secured = { authorizer, authorizationType: AuthorizationType.COGNITO };

api.root.addResource('health').addMethod('GET', integration);
api.root.addResource('stats').addMethod('GET', integration, secured);
api.root.addResource('photos').addMethod('DELETE', integration, secured);

backend.addOutput({ custom: { restApiUrl: api.url } });

// CloudWatch alarms and dashboard
new Alarm(apiStack, 'LambdaErrorAlarm', {
  metric: apiLambda.metricErrors({ period: Duration.minutes(1) }),
  threshold: 1,
  evaluationPeriods: 1,
});
new Alarm(apiStack, 'Api5xxAlarm', {
  metric: api.metricServerError({ period: Duration.minutes(5) }),
  threshold: 1,
  evaluationPeriods: 1,
});

const triggerLambda = backend.postConfirmation.resources.lambda;
const appSync = (metricName: string) =>
  new Metric({
    namespace: 'AWS/AppSync',
    metricName,
    dimensionsMap: { GraphQLAPIId: backend.data.resources.graphqlApi.apiId },
    statistic: 'Sum',
  });

new Dashboard(apiStack, 'SnapshelfDashboard', {
  widgets: [
    [
      new GraphWidget({
        title: 'REST requests and errors',
        left: [api.metricCount(), api.metricClientError(), api.metricServerError()],
      }),
      new GraphWidget({ title: 'REST latency', left: [api.metricLatency()] }),
    ],
    [
      new GraphWidget({
        title: 'Lambda invocations',
        left: [apiLambda.metricInvocations(), triggerLambda.metricInvocations()],
      }),
      new GraphWidget({
        title: 'Lambda errors',
        left: [apiLambda.metricErrors(), triggerLambda.metricErrors()],
      }),
      new GraphWidget({
        title: 'GraphQL errors',
        left: [appSync('4XXError'), appSync('5XXError')],
      }),
    ],
  ],
});
