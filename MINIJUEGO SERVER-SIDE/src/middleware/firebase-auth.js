export function createFirebaseAuthMiddleware(firebaseAuth) {
  return async (request, response, next) => {
    const match = /^Bearer\s+(.+)$/i.exec(request.get("authorization") ?? "");
    if (!match) {
      return response.status(401).json({ error: "Se requiere un token Bearer de Firebase." });
    }

    let user;
    try {
      user = await firebaseAuth.verifyIdToken(match[1]);
    } catch {
      return response.status(401).json({ error: "El token de Firebase no es válido o ha caducado." });
    }

    if (typeof user.uid !== "string" || !user.uid) {
      return response.status(401).json({ error: "El token no identifica un perfil válido." });
    }

    request.authUser = user;
    next();
  };
}
