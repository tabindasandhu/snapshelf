import { DeleteObjectCommand, paginateListObjectsV2, S3Client } from '@aws-sdk/client-s3';
import type { APIGatewayProxyHandler, APIGatewayProxyResult } from 'aws-lambda';

const s3 = new S3Client();

const reply = (statusCode: number, body: object): APIGatewayProxyResult => ({
  statusCode,
  headers: { 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const handler: APIGatewayProxyHandler = async (event) => {
  const Bucket = process.env.BUCKET_NAME!;
  const claims = event.requestContext.authorizer?.claims ?? {};
  const groups = String(claims['cognito:groups'] ?? '')
    .split(/[^\w-]+/)
    .filter(Boolean);
  const route = `${event.httpMethod} ${event.resource}`;
  console.log(JSON.stringify({ route, user: claims.sub, groups }));

  if (route === 'GET /health') return reply(200, { status: 'ok' });

  if (route === 'GET /stats') {
    let photos = 0;
    let bytes = 0;
    const pages = paginateListObjectsV2({ client: s3 }, { Bucket, Prefix: 'photos/' });
    for await (const page of pages) {
      for (const object of page.Contents ?? []) {
        photos += 1;
        bytes += object.Size ?? 0;
      }
    }
    return reply(200, { photos, bytes, groups });
  }

  if (route === 'DELETE /photos') {
    if (!groups.includes('Admins')) return reply(403, { message: 'Admins only' });
    const Key = event.queryStringParameters?.path;
    if (!Key?.startsWith('photos/')) return reply(400, { message: 'Invalid path' });
    await s3.send(new DeleteObjectCommand({ Bucket, Key }));
    return reply(200, { deleted: Key });
  }

  return reply(404, { message: 'Not found' });
};
