import { fetchAuthSession } from 'aws-amplify/auth';
import outputs from '../amplify_outputs.json';

// Calls REST API with Cognito ID token
export async function callApi(path, method = 'GET') {
  const { tokens } = await fetchAuthSession();
  const response = await fetch(`${outputs.custom.restApiUrl}${path}`, {
    method,
    headers: { Authorization: tokens.idToken.toString() },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message ?? response.statusText);
  return body;
}
