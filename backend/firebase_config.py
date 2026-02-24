import json
import os
import firebase_admin
from firebase_admin import credentials, firestore

# Ruta al archivo de cuenta de servicio
SERVICE_ACCOUNT_PATH = os.path.join(os.path.dirname(__file__), 'service-account.json')

# Cargar credenciales desde el archivo JSON
with open(SERVICE_ACCOUNT_PATH, 'r') as f:
    service_account_info = json.load(f)

cred = credentials.Certificate(service_account_info)
firebase_admin.initialize_app(cred)
db = firestore.client()
