const { mockClient } = require('aws-sdk-client-mock');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { STSClient, GetCallerIdentityCommand } = require('@aws-sdk/client-sts');
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

const s3Mock = mockClient(S3Client);
const stsMock = mockClient(STSClient);
const smMock = mockClient(SecretsManagerClient);

process.env.BUCKET = 'test-bucket';
process.env.SECRET_ID = 'practice/db-credentials';
const { handler } = require('./index');

beforeEach(() => {
  s3Mock.reset(); stsMock.reset(); smMock.reset();
  stsMock.on(GetCallerIdentityCommand).resolves({ Arn: 'arn:aws:sts::123:assumed-role/test-role/fn' });
  smMock.on(GetSecretValueCommand).resolves({
    SecretString: JSON.stringify({ username: 'app_user', password: 'secret' }),
  });
  s3Mock.on(PutObjectCommand).resolves({});
});

test('writes a report under reports/ and returns the db user', async () => {
  const result = await handler({});
  expect(result.wrote).toMatch(/^reports\/report-\d+\.txt$/);
  expect(result.dbUser).toBe('app_user');
  expect(result.runningAs).toContain('assumed-role');

  const puts = s3Mock.commandCalls(PutObjectCommand);
  expect(puts).toHaveLength(1);
  expect(puts[0].args[0].input.Bucket).toBe('test-bucket');
});

test('never returns the password', async () => {
  const result = await handler({});
  expect(JSON.stringify(result)).not.toContain('secret');
});

test('uses the key from the event when given', async () => {
  const result = await handler({ key: 'reports/custom.txt' });
  expect(result.wrote).toBe('reports/custom.txt');
});