import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import { get, getDatabase, ref, set, type Database } from "firebase/database";
import type { AppData } from "../types";
import { DEFAULT_CATEGORIES } from "./storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.databaseURL &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Database | null = null;

export function initFirebaseIfReady(): {
  app: FirebaseApp;
  auth: Auth;
  db: Database;
} | null {
  if (!isFirebaseConfigured()) return null;
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    authInstance = getAuth(appInstance);
    dbInstance = getDatabase(appInstance);
  }
  if (!authInstance || !dbInstance) return null;
  return { app: appInstance, auth: authInstance, db: dbInstance };
}

export function onAuthChange(cb: (user: User | null) => void): () => void {
  const ready = initFirebaseIfReady();
  if (!ready) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(ready.auth, cb);
}

export async function signInUser(email: string, password: string): Promise<User> {
  const ready = initFirebaseIfReady();
  if (!ready) {
    throw new Error("Firebase belum dikonfigurasi di file .env");
  }
  const cred = await signInWithEmailAndPassword(ready.auth, email.trim(), password);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  const ready = initFirebaseIfReady();
  if (!ready) return;
  await signOut(ready.auth);
}

function normalizeAppData(raw: Partial<AppData> | null | undefined): AppData {
  return {
    transactions: Array.isArray(raw?.transactions) ? raw.transactions : [],
    goals: (Array.isArray(raw?.goals) ? raw.goals : []).map((g) => ({
      ...g,
      deadline: g.deadline ?? null,
      completed_at: g.completed_at ?? null,
      contributions: Array.isArray(g.contributions) ? g.contributions : [],
    })),
    categories:
      Array.isArray(raw?.categories) && raw.categories.length > 0
        ? raw.categories
        : DEFAULT_CATEGORIES,
    updated_at: typeof raw?.updated_at === "number" ? raw.updated_at : Date.now(),
  };
}

export async function pullUserData(uid: string): Promise<AppData | null> {
  const ready = initFirebaseIfReady();
  if (!ready) return null;
  const snapshot = await get(ref(ready.db, `users/${uid}/appData`));
  if (!snapshot.exists()) return null;
  return normalizeAppData(snapshot.val() as Partial<AppData>);
}

export async function pushUserData(uid: string, data: AppData): Promise<void> {
  const ready = initFirebaseIfReady();
  if (!ready) return;
  await set(ref(ready.db, `users/${uid}/appData`), data);
}
