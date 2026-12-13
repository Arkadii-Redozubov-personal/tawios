import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';

it('loads Firebase and verifies JWKS signatures when Lambda disables require(esm)', () => {
  const result = spawnSync(process.execPath, ['--no-experimental-require-module', '-e', `
    const assert = require('node:assert/strict');
    const crypto = require('node:crypto');
    require('firebase-admin/auth');
    require('firebase-admin/firestore');
    const jwks = require('jwks-rsa');
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const key = { ...publicKey.export({ format: 'jwk' }), kid: 'runtime-test', use: 'sig', alg: 'RS256' };
    const client = jwks({ jwksUri: 'https://unused.invalid/jwks',
      getKeysInterceptor: async () => [key] });
    (async () => {
      const signingKey = await client.getSigningKey('runtime-test');
      const payload = Buffer.from('runtime signature test');
      const signature = crypto.sign('sha256', payload, privateKey);
      assert(crypto.verify('sha256', payload, signingKey.getPublicKey(), signature));
      assert(!crypto.verify('sha256', Buffer.from('tampered'), signingKey.getPublicKey(), signature));
      console.log('Firebase imports and JWKS verification OK');
    })().catch(error => { console.error(error); process.exitCode = 1; });
  `], { encoding: 'utf8', timeout: 15000 });
  expect(result.error).toBeUndefined();
  expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain('Firebase imports and JWKS verification OK');
});
