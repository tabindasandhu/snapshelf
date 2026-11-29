import {
  AdminAddUserToGroupCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';
import type { PostConfirmationTriggerHandler } from 'aws-lambda';

const cognito = new CognitoIdentityProviderClient();
const DEFAULT_GROUP = 'Users';

export const handler: PostConfirmationTriggerHandler = async (event) => {
  // Skip password reset confirmations
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') return event;

  await cognito.send(
    new AdminAddUserToGroupCommand({
      UserPoolId: event.userPoolId,
      Username: event.userName,
      GroupName: DEFAULT_GROUP,
    }),
  );
  console.log(JSON.stringify({ action: 'addedToGroup', group: DEFAULT_GROUP }));
  return event;
};
