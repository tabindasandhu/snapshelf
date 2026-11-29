import { defineStorage } from '@aws-amplify/backend';

export const storage = defineStorage({
  name: 'snapshelfPhotos',
  access: (allow) => ({
    // Everyone signed in views; owners write
    'photos/{entity_id}/*': [
      allow.authenticated.to(['read']),
      allow.entity('identity').to(['read', 'write', 'delete']),
    ],
  }),
});
