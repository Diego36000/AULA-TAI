import assert from "node:assert/strict";
import { test } from "node:test";
import { readApiResponse } from "./api-response.js";

test("surfaces the API's JSON error message", async () => {
  const response = new Response(JSON.stringify({ error: "No se encontró el perfil." }), {
    status: 404,
    headers: { "Content-Type": "application/json" }
  });

  await assert.rejects(readApiResponse(response), {
    message: "No se encontró el perfil."
  });
});

test("reports non-JSON errors with their HTTP status", async () => {
  const response = new Response("<html>server error</html>", {
    status: 500,
    headers: { "Content-Type": "text/html" }
  });

  await assert.rejects(readApiResponse(response), {
    message: "La API respondió con un error HTTP 500 y un formato no válido."
  });
});
