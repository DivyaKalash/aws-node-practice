const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3 = new S3Client({
  region: 'ap-southeast-2',
  requestChecksumCalculation: 'WHEN_REQUIRED',   // keeps presigned PUT simple for curl
});

async function main() {
  const Bucket = process.env.BUCKET;
  const Key = 'reports/from-browser.txt';

  const uploadUrl = await getSignedUrl(s3, new PutObjectCommand({ Bucket, Key }), { expiresIn: 300 });
  const downloadUrl = await getSignedUrl(s3, new GetObjectCommand({ Bucket, Key }), { expiresIn: 300 });

  console.log('UPLOAD URL:\n' + uploadUrl + '\n');
  console.log('DOWNLOAD URL:\n' + downloadUrl);
}

main().catch(err => { console.error(err); process.exit(1); });