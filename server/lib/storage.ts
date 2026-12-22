// command: neon-object-storage-s3-client
import { S3Client, PutObjectCommand, HeadBucketCommand } from '@aws-sdk/client-s3';

const endpoint = process.env.AWS_ENDPOINT_URL_S3;
const region = process.env.AWS_REGION || 'us-east-1';
const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

export const ASSETS_BUCKET = 'assets';

export const s3Client =
  endpoint && accessKeyId && secretAccessKey
    ? new S3Client({
        region,
        endpoint,
        forcePathStyle: true,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      })
    : null;

export async function uploadAssetToStorage(
  key: string,
  body: Buffer | string,
  contentType: string
): Promise<boolean> {
  if (!s3Client) return false;
  await s3Client.send(
    new PutObjectCommand({
      Bucket: ASSETS_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return true;
}

export async function checkStorageHealth(): Promise<boolean> {
  if (!s3Client) return false;
  await s3Client.send(new HeadBucketCommand({ Bucket: ASSETS_BUCKET }));
  return true;
}
