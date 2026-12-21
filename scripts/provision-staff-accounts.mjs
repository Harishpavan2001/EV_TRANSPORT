/**
 * EV-CARE — Secure Idempotent Staff Account Provisioning Script
 *
 * Provisions the Dealer and Company Admin accounts in:
 *   1. Firebase Authentication (Email/Password)
 *   2. Cloud Firestore `users/{uid}` (role & dealership/company identifiers)
 *
 * SECURITY:
 * - Runs locally via Node.js with Firebase Admin SDK — NEVER imported by the app.
 * - Reads credentials from GOOGLE_APPLICATION_CREDENTIALS or ./serviceAccountKey.json.
 * - Never hardcodes passwords and NEVER writes plain-text passwords to Firestore.
 * - Idempotent: safely reuses existing Auth users & Firestore docs without duplicating.
 *
 * USAGE (PowerShell):
 *   npm install --no-save firebase-admin
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\serviceAccountKey.json"
 *   $env:DEALER_TEMP_PASSWORD="<strong-temporary-password>"
 *   $env:ADMIN_TEMP_PASSWORD="<strong-temporary-password>"
 *   node scripts/provision-staff-accounts.mjs
 *
 * If DEALER_TEMP_PASSWORD / ADMIN_TEMP_PASSWORD are omitted, you will be prompted
 * interactively in the terminal (hidden input).
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { initializeApp, cert, applicationDefault, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const ACCOUNTS = [
  {
    envPasswordKey: 'DEALER_TEMP_PASSWORD',
    promptLabel: 'Dealer temporary password (dealer@evcare.com)',
    email: 'dealer@evcare.com',
    profile: {
      fullName: 'EV Care Dealer',
      email: 'dealer@evcare.com',
      phone: '',
      role: 'dealer',
      dealerId: 'DEALER001',
      dealershipName: 'EV Care Chennai',
      city: 'Chennai',
    },
  },
  {
    envPasswordKey: 'ADMIN_TEMP_PASSWORD',
    promptLabel: 'Company Admin temporary password (admin@evcare.com)',
    email: 'admin@evcare.com',
    profile: {
      fullName: 'EV Care Admin',
      email: 'admin@evcare.com',
      phone: '',
      role: 'company',
      companyId: 'EVCARE001',
      department: 'EV Service Operations',
      city: 'Chennai',
    },
  },
];

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    process.stdout.write(`${question}: `);
    const originalWrite = rl._writeToOutput;
    rl._writeToOutput = function (str) {
      if (str === '\r\n' || str === '\n' || str === '\r') {
        process.stdout.write('\n');
      }
      // Suppress echoing password characters
    };
    rl.question('', (answer) => {
      rl._writeToOutput = originalWrite;
      rl.close();
      resolve(answer.trim());
    });
  });
}

function initAdminApp() {
  if (getApps().length > 0) return getApps()[0];

  const envPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const localDefaultPath = path.resolve(process.cwd(), 'serviceAccountKey.json');

  if (envPath && fs.existsSync(envPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(envPath, 'utf8'));
    return initializeApp({ credential: cert(serviceAccount) });
  }

  if (fs.existsSync(localDefaultPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(localDefaultPath, 'utf8'));
    return initializeApp({ credential: cert(serviceAccount) });
  }

  return initializeApp({
    credential: applicationDefault(),
    projectId: 'mg-tata',
  });
}

async function resolvePassword(account) {
  const fromEnv = process.env[account.envPasswordKey]?.trim();
  if (fromEnv) return fromEnv;
  return await promptHidden(account.promptLabel);
}

async function ensureAccount(auth, db, account) {
  let userRecord = null;
  let authCreated = false;

  try {
    userRecord = await auth.getUserByEmail(account.email);
    console.log(`[SKIP AUTH] ${account.email} already exists (UID: ${userRecord.uid}).`);
  } catch (err) {
    if (err?.code === 'auth/user-not-found') {
      const tempPassword = await resolvePassword(account);
      if (!tempPassword || tempPassword.length < 8) {
        throw new Error(
          `Temporary password for ${account.email} must be at least 8 characters.`
        );
      }
      userRecord = await auth.createUser({
        email: account.email,
        password: tempPassword,
        displayName: account.profile.fullName,
        emailVerified: true,
        disabled: false,
      });
      authCreated = true;
      console.log(`[CREATED AUTH] ${account.email} (UID: ${userRecord.uid}).`);
    } else {
      throw err;
    }
  }

  const userDocRef = db.collection('users').doc(userRecord.uid);
  const existingSnap = await userDocRef.get();

  if (!existingSnap.exists) {
    // Never store plain-text passwords in Firestore.
    await userDocRef.set({
      uid: userRecord.uid,
      ...account.profile,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    console.log(`[CREATED DOC] users/${userRecord.uid} (role: ${account.profile.role}).`);
  } else {
    // Preserve existing user fields (e.g. phone, city, createdAt) while ensuring
    // authoritative role and dealer/company identifiers are present.
    const existing = existingSnap.data() || {};
    await userDocRef.set(
      {
        uid: userRecord.uid,
        email: account.profile.email,
        role: account.profile.role,
        fullName: existing.fullName || account.profile.fullName,
        ...(account.profile.role === 'dealer'
          ? {
              dealerId: account.profile.dealerId,
              dealershipName: existing.dealershipName || account.profile.dealershipName,
            }
          : {
              companyId: account.profile.companyId,
              department: existing.department || account.profile.department,
            }),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    console.log(`[VERIFIED DOC] users/${userRecord.uid} updated safely (no duplicate created).`);
  }

  return { uid: userRecord.uid, email: account.email, authCreated };
}

async function main() {
  console.log('=== EV-CARE Staff Account Provisioning ===\n');
  try {
    const app = initAdminApp();
    const auth = getAuth(app);
    const db = getFirestore(app);

    for (const account of ACCOUNTS) {
      await ensureAccount(auth, db, account);
    }

    console.log('\nDone! Both accounts are ready to sign in via the app.');
    console.log('Next step: ask each user to reset their temporary password using "Forgot password?" on the Login screen.');
  } catch (err) {
    console.error('\nProvisioning failed:', err?.message || err);
    console.error(
      '\nMake sure you have:\n' +
        '1. Downloaded a Firebase Service Account JSON key from Firebase Console → Project Settings → Service accounts.\n' +
        '2. Set GOOGLE_APPLICATION_CREDENTIALS or placed it at ./serviceAccountKey.json (gitignored).\n' +
        '3. Installed firebase-admin temporarily: npm install --no-save firebase-admin'
    );
    process.exit(1);
  }
}

main();
