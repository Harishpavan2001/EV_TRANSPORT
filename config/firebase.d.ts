import type { FirebaseApp, FirebaseOptions } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

export declare const firebaseConfig: FirebaseOptions;
export declare const auth: Auth;
export declare const db: Firestore;
declare const app: FirebaseApp;
export default app;
