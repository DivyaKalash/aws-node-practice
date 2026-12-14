const { STSClient, GetCallerIdentityCommand } = require('@aws-sdk/client-sts');

async function main() {
  const sts = new STSClient({ region: 'ap-south-1' });   // no credentials passed
  const me = await sts.send(new GetCallerIdentityCommand({}));
  console.log('I am:', me.Arn);
}

main().catch(err => { console.error(err.name, err.message); process.exit(1); });