import { Router } from "express";

const DIFFICULTIES = new Set(["easy", "normal", "hard", "exam", "ten", "all-questions"]);

function isValidScoreRequest({ field, category, difficulty, score }) {
  return typeof field === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(field) &&
    typeof category === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(category) &&
    typeof difficulty === "string" && DIFFICULTIES.has(difficulty) &&
    Number.isSafeInteger(score) && score >= 0;
}

export function createScoreRoutes({ firestore, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  router.get("/", async (request, response) => {
    const snapshot = await firestore
      .collection("profiles")
      .doc(request.authUser.uid)
      .collection("scores")
      .get();
    const scores = snapshot.docs
      .map(document => document.data())
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

    return response.json({ scores });
  });

  router.post("/", async (request, response) => {
    const scoreRequest = request.body ?? {};
    if (!isValidScoreRequest(scoreRequest)) {
      return response.status(400).json({
        error: "Se requiere field, category, difficulty válida y una puntuación entera no negativa."
      });
    }

    const { field, category, difficulty, score } = scoreRequest;
    const scoreRef = firestore
      .collection("profiles")
      .doc(request.authUser.uid)
      .collection("scores")
      .doc(JSON.stringify([field, category, difficulty]));
    const updatedAt = new Date().toISOString();

    const result = await firestore.runTransaction(async transaction => {
      const existing = await transaction.get(scoreRef);
      const previousScore = existing.exists ? existing.data().maxScore : null;
      if (previousScore !== null && (!Number.isSafeInteger(previousScore) || previousScore < 0)) {
        throw new Error("El récord existente en Firestore no es válido.");
      }

      const isNewRecord = previousScore === null || score > previousScore;
      const scoreData = {
        field,
        category,
        difficulty,
        maxScore: previousScore === null ? score : Math.max(previousScore, score),
        updatedAt: isNewRecord ? updatedAt : existing.data().updatedAt
      };

      if (isNewRecord) transaction.set(scoreRef, scoreData);
      return { score: scoreData, isNewRecord };
    });

    return response.json(result);
  });

  return router;
}
