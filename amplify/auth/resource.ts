import { defineAuth, secret } from '@aws-amplify/backend';
import { postConfirmation } from './post-confirmation/resource';

// Amplify build sets these two variables
const { AWS_BRANCH, AWS_APP_ID } = process.env;
const urls = ['http://localhost:5173/'];
if (AWS_BRANCH && AWS_APP_ID) {
  urls.push(`https://${AWS_BRANCH}.${AWS_APP_ID}.amplifyapp.com/`);
}

export const auth = defineAuth({
  loginWith: {
    email: true,
    externalProviders: {
      google: {
        clientId: secret('GOOGLE_CLIENT_ID'),
        clientSecret: secret('GOOGLE_CLIENT_SECRET'),
        scopes: ['openid', 'email', 'profile'],
        attributeMapping: { email: 'email' },
      },
      callbackUrls: urls,
      logoutUrls: urls,
    },
  },
  groups: ['Admins', 'Users'],
  triggers: { postConfirmation },
  access: (allow) => [allow.resource(postConfirmation).to(['addUserToGroup'])],
});
