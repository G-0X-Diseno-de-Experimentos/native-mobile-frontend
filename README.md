# TextilFlow Mobile

Esta es la unica guia canonica para levantar la app en desarrollo.

## Requisitos

Instala esto una sola vez:

- Node.js 22.11 o superior
- Android Studio
- Android SDK
- Android Emulator
- Android SDK Platform-Tools
- Android SDK Command-line Tools
- al menos un AVD
- Docker Desktop

## Estructura recomendada

El flujo automatico funciona mejor si el repo mobile y el repo backend viven bajo una carpeta comun.

Ejemplo:

```text
workspace/
  mobile/
  backend/
```

Si tu backend esta en otra ruta, define esta variable antes de arrancar:

```powershell
$env:TEXTILFLOW_BACKEND_ROOT = 'C:\ruta\al\backend'
```

## Paso a paso

### 1. Instala dependencias del frontend

Desde la raiz de este repo:

```powershell
npm install
```

### 2. Abre Docker Desktop

Espera a que Docker quede funcionando antes de seguir.

### 3. Verifica la maquina

```powershell
npm run doctor
```

Eso revisa Node, npm, Java, Android SDK, AVDs, Docker, Metro y deteccion del backend.

### 4. Arranca todo

```powershell
npm run dev:android
```

Ese comando intenta:

- levantar el backend con Docker Compose
- abrir o reutilizar un emulador Android
- levantar Metro en `8081`
- compilar, instalar y abrir la app

## Si el flujo automatico falla

Hazlo manualmente en este orden.

### 1. Backend

En la raiz del backend:

```powershell
docker compose up -d --build
```

Valida que responda:

```powershell
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8080/v3/api-docs
```

### 2. Emulador

En la raiz del mobile:

```powershell
npm run android:emulator
```

### 3. Metro

```powershell
npm start
```

### 4. App Android

```powershell
npm run android
```

Si tienes varios dispositivos conectados:

```powershell
npm run android -- --device emulator-5554
```

## Scripts utiles

- `npm run doctor`
- `npm run dev:android`
- `npm run android:emulator`
- `npm run android`
- `npm run android:build`
- `npm run android:clean`

## Configuracion local

La app Android espera el backend local del host Windows en:

```text
http://10.0.2.2:8080
```

## Troubleshooting corto

### Pantalla roja con `500` y URL `/index.bundle`

Eso es Metro o Babel, no el backend.

```powershell
Get-NetTCPConnection -LocalPort 8081 -State Listen | Select-Object OwningProcess
Stop-Process -Id <pid> -Force
npm start -- --reset-cache
```

### El backend no responde

```powershell
docker ps
docker logs --tail 200 textilflow-spring
```

### El emulador no alcanza el backend

Confirma estas dos cosas:

- backend en `http://127.0.0.1:8080`
- frontend Android usando `http://10.0.2.2:8080`
