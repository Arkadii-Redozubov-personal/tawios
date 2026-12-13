import { loadEnvConfig } from '@next/env';
import { readFileSync } from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { getSecurityRules } from 'firebase-admin/security-rules';

async function main() {
  loadEnvConfig(process.cwd());
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS || '', 'utf8');
  const account = JSON.parse(raw);
  if (!projectId || account.project_id !== projectId) throw new Error('Project mismatch');
  const app = initializeApp({ projectId, credential: cert(account) });
  const rules = await getSecurityRules(app).releaseFirestoreRulesetFromSource(readFileSync('firestore.rules', 'utf8'));
  console.log(`Published Firestore rules for ${projectId}: ${rules.name}`);
}
main().catch((error) => { console.error('Rules publication failed:', error.code || error.name); process.exitCode = 1; });
