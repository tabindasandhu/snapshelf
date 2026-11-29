import { defineFunction } from '@aws-amplify/backend';

export const restApi = defineFunction({
  name: 'rest-api',
  resourceGroupName: 'restapi',
});
