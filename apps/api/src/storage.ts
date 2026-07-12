import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "./config.js";

export const s3 = new S3Client({
  endpoint: env.S3_ENDPOINT,
  region: env.S3_REGION,
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY
  }
});

export async function putPrivateObject(key: string, body: Buffer, contentType = "application/octet-stream") {
  await s3.send(
    new PutObjectCommand({
      Bucket: env.S3_PRIVATE_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      ServerSideEncryption: "AES256"
    })
  );
}

export async function signedPrivateDownloadUrl(key: string) {
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: env.S3_PRIVATE_BUCKET,
      Key: key,
      ResponseContentDisposition: "attachment"
    }),
    { expiresIn: env.SIGNED_DOWNLOAD_TTL_SECONDS }
  );
}

export function assertServerControlledObjectKey(key: string) {
  if (key.includes("..") || key.startsWith("/") || /^[a-zA-Z]:/.test(key)) {
    throw new Error("Unsafe object key.");
  }
}
