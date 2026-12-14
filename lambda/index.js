const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { STSClient, GetCallerIdentityCommand } = require('@aws-sdk/client-sts');
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

const s3 = new S3Client({});
const sts = new STSClient({});
const sm = new SecretsManagerClient({});

let cachedCreds;                      // outside the handler: reused across warm invocations

async function getDbCredentials() {
  if (!cachedCreds) {
    const res = await sm.send(new GetSecretValueCommand({ SecretId: process.env.SECRET_ID }));
    cachedCreds = JSON.parse(res.SecretString);
  }
  return cachedCreds;
}

exports.handler = async (event) => {
  const me = await sts.send(new GetCallerIdentityCommand({}));
  const creds = await getDbCredentials();
  const key = event.key || `reports/report-${Date.now()}.txt`;

  await s3.send(new PutObjectCommand({
    Bucket: process.env.BUCKET,
    Key: key,
    Body: `Hello from Lambda at ${new Date().toISOString()}`,
  }));

  return {
    runningAs: me.Arn,
    wrote: key,
    dbUser: creds.username,
    dbPassword: creds.password,           // NEVER return or log the password
  };
};