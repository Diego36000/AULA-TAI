export async function readApiResponse(response) {
  const responseText = await response.text();
  let result = null;
  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      if (!response.ok) {
        throw new Error(`La API respondió con un error HTTP ${response.status} y un formato no válido.`);
      }
      throw new Error("La API devolvió una respuesta con formato no válido.");
    }
  }

  if (!response.ok) {
    const message = typeof result?.error === "string" && result.error
      ? result.error
      : `La API respondió con el estado ${response.status}.`;
    throw new Error(message);
  }

  if (!result || typeof result !== "object" || Array.isArray(result)) {
    throw new Error("La API devolvió una respuesta vacía o no válida.");
  }
  return result;
}
