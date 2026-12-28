import { Router } from "express";

function publicProfile(profile, uid) {
  return {
    uid,
    name: profile.name,
    nickname: profile.nickname,
    email: profile.email,
    createdAt: profile.createdAt
  };
}

export function createProfileRoutes({ firestore, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  router.get("/me", async (request, response) => {
    const profileRef = firestore.collection("profiles").doc(request.authUser.uid);
    const snapshot = await profileRef.get();
    if (!snapshot.exists) return response.status(404).json({ error: "No se encontró el perfil." });
    return response.json({ user: publicProfile(snapshot.data(), snapshot.id) });
  });

  router.put("/me", async (request, response) => {
    const { uid, email, name } = request.authUser;
    if (typeof email !== "string" || !email) {
      return response.status(400).json({ error: "La cuenta de Firebase debe incluir un correo." });
    }

    const profileRef = firestore.collection("profiles").doc(uid);
    const existing = await profileRef.get();
    const previousProfile = existing.exists ? existing.data() : {};
    const now = new Date().toISOString();
    const initialName = typeof name === "string" && name.trim()
      ? name.trim().slice(0, 80)
      : email.split("@")[0];
    const profile = {
      uid,
      name: previousProfile.name ?? initialName,
      nickname: previousProfile.nickname ?? previousProfile.name ?? initialName,
      email: email.toLowerCase(),
      createdAt: previousProfile.createdAt ?? now,
      updatedAt: now
    };

    await profileRef.set(profile, { merge: true });
    return response.json({ user: publicProfile(profile, uid) });
  });

  router.patch("/me", async (request, response) => {
    const changes = request.body ?? {};
    const { name, nickname } = changes;
    if (
      (name !== undefined && typeof name !== "string") ||
      (nickname !== undefined && typeof nickname !== "string") ||
      (name === undefined && nickname === undefined)
    ) {
      return response.status(400).json({ error: "Indica un nombre o un nick de tipo texto." });
    }

    const profileRef = firestore.collection("profiles").doc(request.authUser.uid);
    const existing = await profileRef.get();
    if (!existing.exists) return response.status(404).json({ error: "No se encontró el perfil." });

    const changesToSave = { updatedAt: new Date().toISOString() };
    if (name !== undefined) changesToSave.name = name;
    if (nickname !== undefined) changesToSave.nickname = nickname;
    await profileRef.set(changesToSave, { merge: true });

    return response.json({
      user: publicProfile({ ...existing.data(), ...changesToSave }, request.authUser.uid)
    });
  });

  return router;
}
