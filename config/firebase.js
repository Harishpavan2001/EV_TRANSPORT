import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

export const firebaseConfig = {
    apiKey: "AIzaSyAH-Ww7XiALmG9EKVBKJNFdKECZJAVlwxA",
    authDomain: "mg-tata.firebaseapp.com",
    projectId: "mg-tata",
    storageBucket: "mg-tata.firebasestorage.app",
    messagingSenderId: "436205258974",
    appId: "1:436205258974:web:b69c8f9b63218d24e91a4f"
};

const hasDefaultApp = getApps().some((a) => a.name === "[DEFAULT]");
const app = hasDefaultApp ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
