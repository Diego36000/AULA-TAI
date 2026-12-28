import cors from "cors";
import express from "express";
import { createErrorHandler } from "./middleware/error-handler.js";
import { createFirebaseAuthMiddleware } from "./middleware/firebase-auth.js";
import { createProfileRoutes } from "./routes/profiles.js";
import { createScoreRoutes } from "./routes/scores.js";

export function createApp({ firestore, firebaseAuth, clientOrigin = "http://localhost:5173" }) {
  const app = express();
  const requireAuth = createFirebaseAuthMiddleware(firebaseAuth);

  app.disable("x-powered-by");
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });
  app.use("/api/profiles", createProfileRoutes({ firestore, requireAuth }));
  app.use("/api/scores", createScoreRoutes({ firestore, requireAuth }));
  app.use((_request, response) => {
    response.status(404).json({ error: "Ruta no encontrada." });
  });
  app.use(createErrorHandler());

  return app;
}
