import { createApp } from "./app.js";
import { firebaseAuth, firestore } from "./firebase-admin.js";

if (!process.env.FIREBASE_PROJECT_ID) {
  throw new Error("Configura FIREBASE_PROJECT_ID en el entorno.");
}

const app = createApp({
  firestore,
  firebaseAuth,
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173"
});
const port = Number(process.env.PORT ?? 3001);

const server = app.listen(port, () => {
  console.info(`API disponible en http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
