import React, { useState } from 'react';
import axios from 'axios';
import { useToast } from './Toast';
import './TransactionForm.css';

function TransactionForm({ onTransactionAdded, token }) {
  const [type, setType] = useState('ingreso');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [error, setError] = useState('');
  const { addToast } = useToast();

  const categories = {
    ingreso: ['Salario', 'Freelance', 'Inversión', 'Otro'],
    egreso: ['Ahorro', 'Inversión', 'Transferencia', 'Otro'],
    gasto: ['Comida', 'Transporte', 'Servicios', 'Entretenimiento', 'Salud', 'Otro']
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      await axios.post(
        'http://localhost:5000/api/transactions',
        {
          type,
          amount: parseFloat(amount),
          category,
          description,
          date
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setAmount('');
      setCategory('');
      setDescription('');
      onTransactionAdded();
      addToast(`${type.charAt(0).toUpperCase() + type.slice(1)} agregado exitosamente!`, 'success');
    } catch (err) {
      console.error('Error adding transaction:', err);
      if (err.code === 'ERR_NETWORK' || !err.response) {
        setError('No se puede conectar al servidor. Verifica tu conexión a internet.');
        addToast('Error de conexión', 'error');
      } else {
        setError(err.response?.data?.error || 'Error al agregar transacción');
        addToast('Error al agregar transacción', 'error');
      }
    }
  };

  return (
    <div className="transaction-form">
      <h3>Agregar Transacción</h3>
      {error && <div className="error-message">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="type-selector">
          <button
            type="button"
            className={`type-btn ${type === 'ingreso' ? 'active' : ''}`}
            onClick={() => setType('ingreso')}
          >
            Ingreso
          </button>
          <button
            type="button"
            className={`type-btn ${type === 'egreso' ? 'active' : ''}`}
            onClick={() => setType('egreso')}
          >
            Egreso
          </button>
          <button
            type="button"
            className={`type-btn ${type === 'gasto' ? 'active' : ''}`}
            onClick={() => setType('gasto')}
          >
            Gasto
          </button>
        </div>

        <input
          type="number"
          placeholder="Monto"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          min="0"
          step="0.01"
          required
        />

        <select value={category} onChange={(e) => setCategory(e.target.value)} required>
          <option value="">Seleccionar categoría</option>
          {categories[type].map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Descripción"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        <button type="submit">Agregar</button>
      </form>
    </div>
  );
}

export default TransactionForm;
