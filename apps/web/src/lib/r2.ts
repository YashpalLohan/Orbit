import { S3Client } from '@aws-sdk/client-s3';

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
export const r2Bucket = process.env.R2_BUCKET;
export const r2Configured = Boolean(accountId && accessKeyId && secretAccessKey && r2Bucket);
export const r2 = r2Configured ? new S3Client({ region: 'auto', endpoint: `https://${accountId}.r2.cloudflarestorage.com`, credentials: { accessKeyId: accessKeyId!, secretAccessKey: secretAccessKey! } }) : null;

export const attachmentMaxBytes = 10 * 1024 * 1024;
export const allowedAttachmentTypes = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'text/plain', 'text/csv']);

export function attachmentSignatureMatches(mimeType: string, bytes: Uint8Array): boolean {
  const b = Buffer.from(bytes);
  if (mimeType === 'image/jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (mimeType === 'image/png') return b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === 'image/gif') return b.subarray(0, 6).toString('ascii').startsWith('GIF8');
  if (mimeType === 'image/webp') return b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP';
  if (mimeType === 'application/pdf') return b.subarray(0, 5).toString('ascii') === '%PDF-';
  if (mimeType === 'text/plain' || mimeType === 'text/csv') return !b.includes(0) && !b.toString('utf8').includes('\uFFFD');
  return false;
}
