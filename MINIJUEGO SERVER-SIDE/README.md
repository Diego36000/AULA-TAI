# API REST del minijuego

API Express con Cloud Firestore y Firebase Authentication. Firebase Authentication gestiona las cuentas y las contraseñas; la API verifica los ID tokens de Firebase y asocia cada perfil y sus récords a su UID.

## Estructura del servidor

- `src/server.js`: arranque del servidor HTTP.
- `src/firebase-admin.js`: inicialización de Firebase Admin y sus servicios.
- `src/app.js`: composición de Express, middleware global y montaje de rutas.
- `src/middleware/`: autenticación de tokens Firebase y tratamiento de errores.
- `src/routes/`: endpoints de perfiles y puntuaciones.

## Preparar Firebase

1. En Firebase Console, activa Cloud Firestore.
2. En Authentication, activa el proveedor de correo y contraseña.
3. No habilites escrituras directas a Firestore desde el cliente: la app usa Firebase Admin en el servidor.

## Arranque local

Se necesita Node.js 20 o posterior. Desde esta carpeta, en PowerShell:

```powershell
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

La API requiere credenciales de Google Application Default Credentials con acceso al proyecto. Instala Google Cloud CLI e inicia sesión en local con `gcloud auth application-default login`. Como alternativa, configura `GOOGLE_APPLICATION_CREDENTIALS` en `.env` para apuntar a un archivo de cuenta de servicio guardado fuera del repositorio. No guardes tokens ni claves privadas en el repositorio o en el cliente.

Arranca la API con `npm run dev`; por defecto escucha en `http://localhost:3001`. Ejecuta `npm test` para validar la verificación de tokens y el guardado de récords.

La configuración web de Firebase se lee desde `MINIJUEGO CLIENT-SIDE/.env.local`. Esa configuración se publica en el cliente por diseño; restringe su API key a los dominios y servicios que use la app. Las variables están enumeradas en `.env.example`.

Arranca el cliente desde `MINIJUEGO CLIENT-SIDE` con `npm run dev`.

## Endpoints

| Método | Ruta | Acceso | Uso |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Público | Estado de la API |
| `GET` | `/api/profiles/me` | Token Firebase | Consulta el perfil autenticado |
| `PUT` | `/api/profiles/me` | Token Firebase | Crea o actualiza el perfil verificado |
| `PATCH` | `/api/profiles/me` | Token Firebase | Actualiza nombre y nick |
| `GET` | `/api/scores` | Token Firebase | Lista los récords del perfil |
| `POST` | `/api/scores` | Token Firebase | Guarda la puntuación solo si supera el récord |

El cliente envía `Authorization: Bearer <Firebase ID token>`. El servidor verifica el token con Firebase Admin; nunca acepta un UID enviado por el cliente para decidir a quién pertenecen los datos.

Firestore guarda perfiles en `profiles/{uid}` y las mejores puntuaciones en documentos bajo `profiles/{uid}/scores`, con un identificador determinista basado en banco, categoría y dificultad. Los récords se actualizan con una transacción.

El cambio de contraseña se inicia desde el cliente con el correo de restablecimiento de Firebase Authentication; Firebase verifica el enlace enviado a la dirección de la cuenta.

La puntuación sigue llegando desde el cliente: esto guarda el máximo, pero no demuestra que una partida se haya jugado legítimamente. Para impedir puntuaciones manipuladas habría que validar también la partida en el servidor.

Para desplegar, compila el cliente con sus variables `VITE_FIREBASE_*` y `VITE_API_URL`, y configura el servidor con `FIREBASE_PROJECT_ID`, `CLIENT_ORIGIN` y una identidad de servicio con permisos de Firestore. Si la base de datos no se llama `(default)`, configura también `FIRESTORE_DATABASE_ID` con su ID. En producción, usa HTTPS y credenciales de servicio administradas por la plataforma; no subas claves privadas al repositorio.
