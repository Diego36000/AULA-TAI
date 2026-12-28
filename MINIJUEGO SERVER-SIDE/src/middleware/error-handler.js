export function createErrorHandler() {
  return (error, _request, response, _next) => {
    if (error.type === "entity.parse.failed") {
      return response.status(400).json({ error: "El cuerpo de la petición no contiene JSON válido." });
    }
    if (error.type === "entity.too.large") {
      return response.status(413).json({ error: "El cuerpo de la petición supera el tamaño permitido." });
    }

    console.error("Error al procesar una petición de la API:", error);
    return response.status(500).json({ error: "Error interno del servidor." });
  };
}
