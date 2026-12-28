import { auth } from "./firebase.js";
import { readApiResponse } from "./api-response.js";

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3001/api").replace(/\/$/, "");

export async function requestApi(path, { method = "GET", body, token } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const idToken = token ?? await auth.currentUser?.getIdToken();
  if (idToken) headers.Authorization = `Bearer ${idToken}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("No se pudo conectar con la API. Comprueba que el servidor esté iniciado.");
    }
    throw error;
  }

  return readApiResponse(response);
}
