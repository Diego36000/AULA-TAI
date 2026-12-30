import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.js";

const usersByToken = new Map([
  ["user-one-token", {
    uid: "profile-one",
    name: "Estudiante",
    email: "estudiante@example.test"
  }],
  ["user-two-token", {
    uid: "profile-two",
    name: "Otra persona",
    email: "otra@example.test"
  }]
]);

let server;
let baseUrl;

function createFakeFirestore() {
  const documents = new Map();

  function documentReference(path, id) {
    return {
      id,
      async get() {
        const value = documents.get(path);
        return { exists: value !== undefined, id, data: () => value };
      },
      async set(value, { merge = false } = {}) {
        documents.set(path, merge ? { ...documents.get(path), ...value } : value);
      },
      collection(name) {
        return collectionReference(`${path}/${name}`);
      }
    };
  }

  function collectionReference(path) {
    return {
      doc(id) {
        return documentReference(`${path}/${id}`, id);
      },
      async get() {
        const docs = [...documents.entries()]
          .filter(([documentPath]) => {
            const relativePath = documentPath.slice(path.length + 1);
            return documentPath.startsWith(`${path}/`) && !relativePath.includes("/");
          })
          .map(([documentPath, value]) => ({
            id: documentPath.split("/").at(-1),
            data: () => value
          }));
        return { docs };
      }
    };
  }

  return {
    collection: collectionReference,
    async runTransaction(callback) {
      const writes = [];
      const result = await callback({
        get: reference => reference.get(),
        set: (reference, value) => writes.push([reference, value])
      });
      await Promise.all(writes.map(([reference, value]) => reference.set(value)));
      return result;
    }
  };
}

before(async () => {
  const firestore = createFakeFirestore();
  const firebaseAuth = {
    async verifyIdToken(token) {
      const user = usersByToken.get(token);
      if (!user) throw new Error("Invalid Firebase ID token.");
      return user;
    }
  };
  server = createApp({ firestore, firebaseAuth }).listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
});

async function request(path, { token, ...options } = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  return { status: response.status, body: await response.json() };
}

test("verifies Firebase tokens and stores only each profile's highest score", async () => {
  const unauthenticated = await request("/scores");
  assert.equal(unauthenticated.status, 401);

  const invalidToken = await request("/scores", { token: "invalid-token" });
  assert.equal(invalidToken.status, 401);

  const profile = await request("/profiles/me", {
    method: "PUT",
    token: "user-one-token",
    body: JSON.stringify({ uid: "profile-two", name: "Perfil falso" })
  });
  assert.equal(profile.status, 200);
  assert.equal(profile.body.user.uid, "profile-one");
  assert.equal(profile.body.user.name, "Estudiante");
  assert.equal(profile.body.user.nickname, "Estudiante");

  const updatedProfile = await request("/profiles/me", {
    method: "PATCH",
    token: "user-one-token",
    body: JSON.stringify({ name: "Nombre nuevo", nickname: "nick-nuevo" })
  });
  assert.equal(updatedProfile.body.user.name, "Nombre nuevo");
  assert.equal(updatedProfile.body.user.nickname, "nick-nuevo");

  const profileAfterSync = await request("/profiles/me", {
    method: "PUT",
    token: "user-one-token"
  });
  assert.equal(profileAfterSync.body.user.name, "Nombre nuevo");
  assert.equal(profileAfterSync.body.user.nickname, "nick-nuevo");

  const firstScore = await request("/scores", {
    method: "POST",
    token: "user-one-token",
    body: JSON.stringify({
      field: "tai2026",
      category: "all",
      difficulty: "normal",
      score: 1200
    })
  });
  assert.equal(firstScore.body.isNewRecord, true);
  assert.equal(firstScore.body.score.maxScore, 1200);

  const lowerScore = await request("/scores", {
    method: "POST",
    token: "user-one-token",
    body: JSON.stringify({
      field: "tai2026",
      category: "all",
      difficulty: "normal",
      score: 900
    })
  });
  assert.equal(lowerScore.body.isNewRecord, false);
  assert.equal(lowerScore.body.score.maxScore, 1200);

  const savedScores = await request("/scores", { token: "user-one-token" });
  assert.equal(savedScores.body.scores.length, 1);
  assert.equal(savedScores.body.scores[0].maxScore, 1200);

  const otherProfile = await request("/profiles/me", {
    method: "PUT",
    token: "user-two-token"
  });
  assert.equal(otherProfile.body.user.uid, "profile-two");
  const otherScores = await request("/scores", { token: "user-two-token" });
  assert.deepEqual(otherScores.body.scores, []);
});

test("accepts scores from the new difficulty modes", async () => {
  for (const difficulty of ["ten", "all-questions"]) {
    const savedScore = await request("/scores", {
      method: "POST",
      token: "user-two-token",
      body: JSON.stringify({
        field: "tai2026",
        category: "all",
        difficulty,
        score: 500
      })
    });

    assert.equal(savedScore.status, 200);
    assert.equal(savedScore.body.score.difficulty, difficulty);
  }
});
