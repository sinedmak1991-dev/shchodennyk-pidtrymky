import { deleteApp, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

/**
 * Конфігурація Firebase автоматично підтягується з `firebase-applet-config.json`.
 * Локальне кешування Firestore (IndexedDB) прискорює повторне відкриття на смартфонах.
 */
const app = initializeApp(firebaseConfig);

function createFirestoreClient(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreClient();
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Вхід користувача за Email та паролем (Firebase Authentication).
 */
export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

/**
 * Надсилання листа для скидання пароля (Firebase Authentication).
 */
export async function resetPasswordByEmail(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

/**
 * Вихід із поточного облікового запису Firebase.
 */
export async function signOutFirebase() {
  return signOut(auth);
}

/**
 * Створення нового облікового запису (асистента або батьків) через вторинний
 * екземпляр Firebase App, щоб не розлогінювати поточного адміністратора.
 */
export async function createUserAccountViaSecondaryApp(
  email: string,
  temporaryPassword: string
): Promise<string> {
  const secondaryAppName = `Secondary_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim(),
      temporaryPassword
    );
    const newUid = credential.user.uid;
    await signOut(secondaryAuth);
    return newUid;
  } finally {
    await deleteApp(secondaryApp).catch(() => {
      // ignore cleanup errors
    });
  }
}

/**
 * Перетворення кодів помилок Firebase Auth на зрозумілі українські повідомлення.
 */
export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Невірний email або пароль. Перевірте введені дані.';
    case 'auth/invalid-email':
      return 'Некоректний формат електронної пошти.';
    case 'auth/user-disabled':
      return 'Цей обліковий запис заблоковано адміністратором.';
    case 'auth/email-already-in-use':
      return 'Користувач із таким email уже зареєстрований у системі.';
    case 'auth/weak-password':
      return 'Пароль занадто слабкий (потрібно щонайменше 6 символів).';
    case 'auth/too-many-requests':
      return 'Забагато спроб входу. Спробуйте повторити пізніше.';
    case 'auth/operation-not-allowed':
      return 'Вхід за Email та паролем ще не активовано у Firebase Console (Authentication → Sign-in method → Email/Password).';
    case 'auth/network-request-failed':
      return 'Помилка мережі. Перевірте підключення до інтернету.';
    default:
      return error instanceof Error
        ? error.message
        : 'Сталася помилка авторизації. Спробуйте ще раз.';
  }
}
