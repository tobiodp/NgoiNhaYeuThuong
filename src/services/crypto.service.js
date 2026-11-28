import crypto from 'node:crypto';
import { envConfig } from '../config/env.config.js';
import { CRYPTO_CONSTANTS } from '../constants/index.js';

const encryptionKey = Buffer.from(envConfig.dataEncryptionKey, 'hex');
if (encryptionKey.length !== CRYPTO_CONSTANTS.KEY_BYTES) {
  throw new Error(`DATA_ENCRYPTION_KEY must decode to ${CRYPTO_CONSTANTS.KEY_BYTES} bytes.`);
}

export const cryptoService = {
  encryptText(plainText) {
    const iv = crypto.randomBytes(CRYPTO_CONSTANTS.IV_BYTES);
    const cipher = crypto.createCipheriv(CRYPTO_CONSTANTS.ALGORITHM, encryptionKey, iv);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    return {
      cipher: encrypted.toString('base64'),
      iv: iv.toString('base64'),
      tag: cipher.getAuthTag().toString('base64')
    };
  },

  decryptText(data) {
    const decipher = crypto.createDecipheriv(
      CRYPTO_CONSTANTS.ALGORITHM,
      encryptionKey,
      Buffer.from(data.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(data.tag, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(data.cipher, 'base64')),
      decipher.final()
    ]).toString('utf8');
  },

  hashSecret(value) {
    return crypto
      .createHash(CRYPTO_CONSTANTS.HASH_ALGORITHM)
      .update(String(value))
      .digest('hex');
  },

  generateSecretCode() {
    const {
      SECRET_CODE_PREFIX,
      SECRET_CODE_ALPHABET,
      SECRET_CODE_GROUPS,
      SECRET_CODE_GROUP_LENGTH
    } = CRYPTO_CONSTANTS;

    const groups = [];
    for (let g = 0; g < SECRET_CODE_GROUPS; g += 1) {
      let chunk = '';
      for (let i = 0; i < SECRET_CODE_GROUP_LENGTH; i += 1) {
        chunk += SECRET_CODE_ALPHABET[crypto.randomInt(0, SECRET_CODE_ALPHABET.length)];
      }
      groups.push(chunk);
    }
    return `${SECRET_CODE_PREFIX}-${groups.join('-')}`;
  }
};
