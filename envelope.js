const { KMSClient, GenerateDataKeyCommand, DecryptCommand } = require('@aws-sdk/client-kms');
const crypto = require('crypto');

const kms = new KMSClient({ region: 'ap-southeast-2' });

async function encrypt(plaintext) {
  // 1. Ask KMS for a data key: we get it plain AND encrypted
  const { Plaintext: dataKey, CiphertextBlob: encryptedKey } = await kms.send(
    new GenerateDataKeyCommand({ KeyId: 'alias/practice', KeySpec: 'AES_256' }));

  // 2. Encrypt the data locally with the plain data key (AES-256-GCM)
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', dataKey, iv);
  const data = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  // 3. Wipe the plain data key from memory; keep only the encrypted one
  dataKey.fill(0);

  return { data, iv, tag, encryptedKey };     // store all four together
}

async function decrypt({ data, iv, tag, encryptedKey }) {
  // 4. Ask KMS to decrypt the DATA KEY (not the data)
  const { Plaintext: dataKey } = await kms.send(new DecryptCommand({ CiphertextBlob: encryptedKey }));

  // 5. Decrypt the data locally
  const decipher = crypto.createDecipheriv('aes-256-gcm', dataKey, iv);
  decipher.setAuthTag(tag);
  const result = Buffer.concat([decipher.update(data), decipher.final()]);
  dataKey.fill(0);
  return result;
}

async function main() {
  const secret = 'Connector token for tenant acme: xoxb-FAKE-12345';

  const envelope = await encrypt(Buffer.from(secret));
  console.log('Encrypted data (base64):', envelope.data.toString('base64'));
  console.log('Encrypted data key size:', envelope.encryptedKey.length, 'bytes');

  const back = await decrypt(envelope);
  console.log('Decrypted:', back.toString());
}

main().catch(err => { console.error(err.name, err.message); process.exit(1); });