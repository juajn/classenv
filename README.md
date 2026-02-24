# Control de Gastos App

Aplicación de control de gastos personales con React (frontend), Flask (backend) y Firebase (autenticación y base de datos).

## Estructura del Proyecto

```
clasenv/
├── backend/
│   ├── app.py              # API principal de Flask
│   ├── firebase_config.py  # Configuración de Firebase Admin
│   ├── requirements.txt    # Dependencias Python
│   └── .env.example        # Ejemplo de variables de entorno
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js
│   │   ├── App.css
│   │   ├── index.js
│   │   ├── firebase.js     # Configuración Firebase cliente
│   │   └── components/
│   │       ├── Login.js
│   │       ├── Login.css
│   │       ├── Dashboard.js
│   │       ├── Dashboard.css
│   │       ├── TransactionForm.js
│   │       └── TransactionForm.css
│   ├── package.json
│   └── .env.example
└── firestore.rules
```

## Configuración de Firebase

### 1. Crear proyecto en Firebase Console

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Crea un nuevo proyecto
3. Habilita **Authentication** con Email/Password
4. Habilita **Firestore Database**

### 2. Obtener clave privada de Firebase (Backend)

**Opción A: Usar archivo JSON (recomendado)**

1. Ve a [Firebase Console](https://console.firebase.google.com/project/classenv-ec6c8)
2. Click en el ícono de ⚙️ (configuración) junto a "Project Overview"
3. Selecciona **Cuentas de servicio**
4. Click en **Generar nueva clave privada**
5. Descarga el archivo JSON
6. Cópialo a `backend/service-account.json`

**Opción B: Usar variables de entorno**

1. En Firebase Console → Cuentas de servicio → Generar nueva clave privada
2. Copia el contenido del archivo JSON
3. Pega los valores en `backend/.env`

### 3. Configurar variables de entorno

#### Frontend (frontend/.env)
Copia `frontend/.env.example` a `frontend/.env` y completa con tus valores:

```env
REACT_APP_FIREBASE_API_KEY=tu_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=tu_proyecto_id
REACT_APP_FIREBASE_STORAGE_BUCKET=tu_proyecto.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=tu_messaging_sender_id
REACT_APP_FIREBASE_APP_ID=tu_app_id
```

#### Backend (backend/.env)
Copia `backend/.env.example` a `backend/.env` y completa con tu clave privada de Firebase:

```env
FIREBASE_TYPE=service_account
FIREBASE_PROJECT_ID=tu_proyecto_id
FIREBASE_PRIVATE_KEY_ID=tu_private_key_id
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\nTU_CLAVE_PRIVATE\n-----END PRIVATE KEY-----
FIREBASE_CLIENT_EMAIL=tu_cuenta@tu_proyecto.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=tu_client_id
```

Para obtener la clave privada:
1. Firebase Console → Configuración del proyecto → Cuentas de servicio
2. Genera nueva clave privada

## Instalación

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

El backend correrá en `http://localhost:5000`

### Frontend
```bash
cd frontend
npm install
npm start
```

El frontend correrá en `http://localhost:3000`

## API Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | /api/transactions | Obtener todas las transacciones |
| POST | /api/transactions | Crear nueva transacción |
| DELETE | /api/transactions/{id} | Eliminar transacción |
| GET | /api/balance | Obtener balance general |
| GET | /api/summary/{type} | Obtener resumen por tipo |

## Tipos de Transacción

- **ingreso**: Dinero que entra (salario, freelance, etc.)
- **egreso**: Dinero que sale de tu cuenta (ahorro, inversión, transferencia)
- **gasto**: Dinero gastado en productos/servicios

## Seguridad

Edita `firestore.rules` para configurar reglas de seguridad apropiadas:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```
