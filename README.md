# Aula TAI

Minijuego de estudio con una aplicación cliente y una API que guarda perfiles y récords en Firebase.

## Componentes

- `MINIJUEGO CLIENT-SIDE/`: cliente React/Vite con autenticación Firebase.
- `MINIJUEGO SERVER-SIDE/`: API Express que verifica tokens de Firebase y guarda datos en Cloud Firestore.
- `firebase.json` y `.github/workflows/`: configuración para compilar y desplegar el cliente en Firebase Hosting.

## Requisitos

- Node.js 20 o posterior.
- Un proyecto de Firebase con Authentication (correo y contraseña) y Cloud Firestore configurados.
- Google Cloud CLI para autenticar la API localmente.

## Ejecución local

En una terminal, configura y arranca la API:

```powershell
cd "MINIJUEGO SERVER-SIDE"
Copy-Item .env.example .env
npm ci
gcloud auth application-default login
npm run dev
```

En otra terminal, configura y arranca el cliente:

```powershell
cd "MINIJUEGO CLIENT-SIDE"
Copy-Item .env.example .env.local
npm ci
npm run dev
```

Completa `MINIJUEGO CLIENT-SIDE/.env.local` con la configuración web de Firebase. La API local escucha en el puerto `3001`; el cliente usa `http://localhost:3001/api` por defecto. Para más detalles de configuración del servidor, consulta `MINIJUEGO SERVER-SIDE/README.md`.

## Modos de partida

Además de Fácil, Normal, Difícil y el examen de prueba, se puede elegir una partida de 10 preguntas sin multiplicador por racha o jugar con todas las preguntas disponibles y un multiplicador de racha de hasta x2. Las preguntas con alguna respuesta de más de 35 palabras tienen 45 segundos; las demás, 30.

## Pruebas

Ejecuta `npm test` desde las carpetas `MINIJUEGO CLIENT-SIDE` y `MINIJUEGO SERVER-SIDE`.

## Seguridad y despliegue

No añadas archivos `.env`, claves privadas ni credenciales de cuentas de servicio al repositorio. `.env.example` contiene solo valores de ejemplo. La configuración web de Firebase se entrega al navegador y no es una credencial privada; restringe su API key en Firebase Console. El despliegue de Hosting requiere configurar el secreto `FIREBASE_SERVICE_ACCOUNT_AULA_TAI` en GitHub Actions.

Para colaborar, crea una rama para tus cambios y abre un pull request hacia `main`.
