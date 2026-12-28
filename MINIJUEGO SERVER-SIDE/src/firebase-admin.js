import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) {
  throw new Error("Configura FIREBASE_PROJECT_ID en el entorno.");
}
const databaseId = process.env.FIRESTORE_DATABASE_ID ?? "(default)";

const firebaseApp = initializeApp({
  credential: applicationDefault(),
  projectId
}, "tai-minigame-api");

export const firebaseAuth = getAuth(firebaseApp);
export const firestore = getFirestore(firebaseApp, databaseId);
