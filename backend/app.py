from flask import Flask, request, jsonify
from flask_cors import CORS
from firebase_config import db
import firebase_admin
from firebase_admin import auth, firestore
from functools import wraps
import os
from datetime import datetime

app = Flask(__name__)
CORS(app, origins="http://localhost:3000")

# Helper function to convert Firestore timestamps to ISO strings
def serialize_document(doc):
    data = doc.to_dict()
    data['id'] = doc.id
    for key, value in data.items():
        # Check if value has a method to convert to datetime (Firestore Timestamp)
        if hasattr(value, 'isoformat'):
            data[key] = value.isoformat()
    return data

# Verificar token de Firebase
def verify_firebase_token(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return jsonify({'error': 'No authorization header'}), 401
        
        try:
            id_token = auth_header.split(' ')[1]
            decoded_token = auth.verify_id_token(id_token)
            request.user_uid = decoded_token['uid']
            request.user_email = decoded_token.get('email')
        except Exception as e:
            return jsonify({'error': f'Invalid token: {str(e)}'}), 401
        
        return f(*args, **kwargs)
    return decorated_function

# Rutas de transacciones
@app.route('/api/transactions', methods=['GET', 'POST'])
@verify_firebase_token
def handle_transactions():
    user_id = request.user_uid
    
    if request.method == 'GET':
        # Obtener todas las transacciones del usuario
        transactions_ref = db.collection('users').document(user_id).collection('transactions')
        transactions = [serialize_document(doc) for doc in transactions_ref.order_by('date', direction='DESCENDING').stream()]
        return jsonify(transactions)
    
    if request.method == 'POST':
        data = request.json
        data['user_id'] = user_id
        data['created_at'] = firestore.SERVER_TIMESTAMP
        
        doc_ref = db.collection('users').document(user_id).collection('transactions').add(data)
        return jsonify({'id': doc_ref[1].id, 'message': 'Transacción creada'}), 201

@app.route('/api/transactions/<transaction_id>', methods=['DELETE'])
@verify_firebase_token
def delete_transaction(transaction_id):
    user_id = request.user_uid
    db.collection('users').document(user_id).collection('transactions').document(transaction_id).delete()
    return jsonify({'message': 'Transacción eliminada'}), 200

# Balance
@app.route('/api/balance', methods=['GET'])
@verify_firebase_token
def get_balance():
    user_id = request.user_uid
    transactions_ref = db.collection('users').document(user_id).collection('transactions')
    
    total_income = 0
    total_expense = 0
    total_outflow = 0
    
    for doc in transactions_ref.stream():
        transaction = doc.to_dict()
        if transaction.get('type') == 'ingreso':
            total_income += transaction.get('amount', 0)
        elif transaction.get('type') == 'egreso':
            total_outflow += transaction.get('amount', 0)
        elif transaction.get('type') == 'gasto':
            total_expense += transaction.get('amount', 0)
    
    balance = total_income - total_outflow - total_expense
    
    return jsonify({
        'total_income': total_income,
        'total_outflow': total_outflow,
        'total_expense': total_expense,
        'balance': balance
    })

# Resumen por categoría
@app.route('/api/summary/<transaction_type>', methods=['GET'])
@verify_firebase_token
def get_summary(transaction_type):
    user_id = request.user_uid
    transactions_ref = db.collection('users').document(user_id).collection('transactions')
    
    summary = {}
    for doc in transactions_ref.where('type', '==', transaction_type).stream():
        transaction = doc.to_dict()
        category = transaction.get('category', 'Sin categoría')
        summary[category] = summary.get(category, 0) + transaction.get('amount', 0)
    
    return jsonify(summary)

# Eventos del calendario
@app.route('/api/events', methods=['GET', 'POST'])
@verify_firebase_token
def handle_events():
    user_id = request.user_uid
    
    if request.method == 'GET':
        # Obtener todos los eventos del usuario
        events_ref = db.collection('users').document(user_id).collection('events')
        events = [serialize_document(doc) for doc in events_ref.order_by('date').stream()]
        return jsonify(events)
    
    if request.method == 'POST':
        data = request.json
        data['user_id'] = user_id
        data['created_at'] = firestore.SERVER_TIMESTAMP
        
        doc_ref = db.collection('users').document(user_id).collection('events').add(data)
        return jsonify({'id': doc_ref[1].id, 'message': 'Evento creado'}), 201

@app.route('/api/events/<event_id>', methods=['DELETE'])
@verify_firebase_token
def delete_event(event_id):
    user_id = request.user_uid
    db.collection('users').document(user_id).collection('events').document(event_id).delete()
    return jsonify({'message': 'Evento eliminado'}), 200

# Notas
@app.route('/api/notes', methods=['GET', 'POST'])
@verify_firebase_token
def handle_notes():
    user_id = request.user_uid
    
    if request.method == 'GET':
        # Obtener todas las notas del usuario
        notes_ref = db.collection('users').document(user_id).collection('notes')
        notes = [serialize_document(doc) for doc in notes_ref.order_by('created_at', direction='DESCENDING').stream()]
        return jsonify(notes)
    
    if request.method == 'POST':
        data = request.json
        data['user_id'] = user_id
        data['created_at'] = firestore.SERVER_TIMESTAMP
        
        doc_ref = db.collection('users').document(user_id).collection('notes').add(data)
        return jsonify({'id': doc_ref[1].id, 'message': 'Nota creada'}), 201

@app.route('/api/notes/<note_id>', methods=['DELETE'])
@verify_firebase_token
def delete_note(note_id):
    user_id = request.user_uid
    db.collection('users').document(user_id).collection('notes').document(note_id).delete()
    return jsonify({'message': 'Nota eliminada'}), 200

# Eliminar todos los datos del usuario
@app.route('/api/user/data', methods=['DELETE'])
@verify_firebase_token
def delete_user_data():
    user_id = request.user_uid
    
    # Eliminar todas las subcolecciones del usuario
    collections_to_delete = ['transactions', 'events', 'notes']
    
    for collection_name in collections_to_delete:
        try:
            docs = db.collection('users').document(user_id).collection(collection_name).stream()
            for doc in docs:
                doc.reference.delete()
        except Exception as e:
            print(f'Error deleting {collection_name}: {e}')
    
    return jsonify({'message': 'Todos los datos del usuario han sido eliminados'}), 200

# Obtener estadísticas del usuario
@app.route('/api/user/stats', methods=['GET'])
@verify_firebase_token
def get_user_stats():
    user_id = request.user_uid
    
    # Contar documentos en cada colección
    stats = {}
    collections = ['transactions', 'events', 'notes']
    
    for collection_name in collections:
        try:
            count = 0
            docs = db.collection('users').document(user_id).collection(collection_name).stream()
            for doc in docs:
                count += 1
            stats[collection_name] = count
        except Exception as e:
            stats[collection_name] = 0
    
    return jsonify(stats), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
