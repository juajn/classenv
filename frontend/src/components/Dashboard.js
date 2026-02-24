import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';
import TransactionForm from './TransactionForm';
import Calendar from './Calendar';
import Notes from './Notes';
import Profile from './Profile';
import ErrorPage from './ErrorPage';
import { useToast } from './Toast';
import { jsPDF } from 'jspdf';
import './Dashboard.css';

function Dashboard({ token, onLogout }) {
  const [balance, setBalance] = useState({
    total_income: 0,
    total_outflow: 0,
    total_expense: 0,
    balance: 0
  });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterType, setFilterType] = useState('all');
  const { addToast } = useToast();

  const fetchData = async () => {
    try {
      setError(null);
      const [balanceRes, transactionsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/balance', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/transactions', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setBalance(balanceRes.data);
      setTransactions(transactionsRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
      if (err.code === 'ERR_NETWORK' || !err.response) {
        setError('No se puede conectar al servidor. Verifica tu conexión a internet.');
      } else if (err.response?.status === 404) {
        setError('El servidor no responde. Asegúrate de que esté corriendo.');
      } else {
        setError(err.response?.data?.error || 'Error al cargar los datos');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    
    return () => unsubscribe();
  }, [token]);

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/transactions/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
    } catch (err) {
      console.error('Error deleting transaction:', err);
      addToast('Error al eliminar la transacción', 'error');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    addToast('Sesión cerrada', 'info');
    onLogout();
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP'
    }).format(amount);
  };

  const getTypeClass = (type) => {
    switch (type) {
      case 'ingreso': return 'type-income';
      case 'egreso': return 'type-outflow';
      case 'gasto': return 'type-expense';
      default: return '';
    }
  };

  // Filtrar transacciones
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      // Filtro por texto
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        const matchesSearch = 
          t.description?.toLowerCase().includes(search) ||
          t.category?.toLowerCase().includes(search) ||
          t.type?.toLowerCase().includes(search);
        if (!matchesSearch) return false;
      }

      // Filtro por tipo
      if (filterType !== 'all' && t.type !== filterType) {
        return false;
      }

      // Filtro por fecha
      if (startDate && t.date < startDate) return false;
      if (endDate && t.date > endDate) return false;

      return true;
    });
  }, [transactions, searchTerm, startDate, endDate, filterType]);

  // Calcular balance filtrado
  const filteredBalance = useMemo(() => {
    return filteredTransactions.reduce((acc, t) => {
      if (t.type === 'ingreso') acc.total_income += t.amount;
      else if (t.type === 'egreso') acc.total_outflow += t.amount;
      else if (t.type === 'gasto') acc.total_expense += t.amount;
      acc.balance = acc.total_income - acc.total_outflow - acc.total_expense;
      return acc;
    }, { total_income: 0, total_outflow: 0, total_expense: 0, balance: 0 });
  }, [filteredTransactions]);

  // Exportar a PDF
  const exportToPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header con gradiente
    doc.setFillColor(102, 126, 234);
    doc.rect(0, 0, pageWidth, 45, 'F');
    
    // Título
    doc.setFontSize(28);
    doc.setTextColor(255, 255, 255);
    doc.text('ClassEnv', pageWidth / 2, 22, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255, 0.9);
    const dateText = `Reporte de Gastos - ${new Date().toLocaleDateString('es-CO')}`;
    doc.text(dateText, pageWidth / 2, 38, { align: 'center' });
    
    // Filtros aplicados
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    let filterText = `Transacciones: ${filteredTransactions.length}`;
    if (startDate || endDate) {
      filterText += ` | Período: ${startDate || '...'} a ${endDate || '...'}`;
    }
    if (filterType !== 'all') {
      filterText += ` | Tipo: ${filterType}`;
    }
    if (searchTerm) {
      filterText += ` | Búsqueda: "${searchTerm}"`;
    }
    doc.text(filterText, pageWidth / 2, 52, { align: 'center' });
    
    // Resumen
    doc.setFillColor(245, 247, 250);
    doc.rect(0, 55, pageWidth, 25, 'F');
    
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    
    const summaryY = 72;
    doc.text(`Ingresos: ${formatCurrency(filteredBalance.total_income)}`, 30, summaryY);
    doc.text(`Egresos: ${formatCurrency(filteredBalance.total_outflow)}`, 80, summaryY);
    doc.text(`Gastos: ${formatCurrency(filteredBalance.total_expense)}`, 130, summaryY);
    doc.setFont(undefined, 'bold');
    doc.text(`Balance: ${formatCurrency(filteredBalance.balance)}`, 30, summaryY + 10);
    doc.setFont(undefined, 'normal');
    
    // Tabla de transacciones
    let yPos = 95;
    
    // Encabezados
    doc.setFillColor(102, 126, 234);
    doc.rect(10, yPos - 5, pageWidth - 20, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.text('Fecha', 15, yPos + 2);
    doc.text('Tipo', 45, yPos + 2);
    doc.text('Categoría', 75, yPos + 2);
    doc.text('Descripción', 110, yPos + 2);
    doc.text('Monto', 165, yPos + 2);
    
    yPos += 12;
    
    // Datos
    filteredTransactions.forEach((t, index) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      
      // Alternar colores
      if (index % 2 === 0) {
        doc.setFillColor(250, 250, 250);
        doc.rect(10, yPos - 4, pageWidth - 20, 8, 'F');
      }
      
      doc.setTextColor(60, 60, 60);
      doc.setFontSize(8);
      doc.text(t.date || '', 15, yPos + 2);
      
      // Color según tipo
      if (t.type === 'ingreso') {
        doc.setTextColor(34, 139, 34);
      } else if (t.type === 'egreso') {
        doc.setTextColor(220, 53, 69);
      } else {
        doc.setTextColor(255, 140, 0);
      }
      doc.text(t.type || '', 45, yPos + 2);
      
      doc.setTextColor(60, 60, 60);
      doc.text(t.category || '', 75, yPos + 2);
      doc.text(t.description?.substring(0, 25) || '', 110, yPos + 2);
      
      doc.setFont(undefined, 'bold');
      const amountPrefix = t.type === 'ingreso' ? '+' : '-';
      doc.text(`${amountPrefix}${formatCurrency(t.amount)}`, 165, yPos + 2);
      doc.setFont(undefined, 'normal');
      
      yPos += 10;
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `Página ${i} de ${pageCount} | ClassEnv - Reporte de Gastos`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      );
    }
    
    doc.save(`classenv-gastos-${new Date().toISOString().split('T')[0]}.pdf`);
    addToast('PDF exportado exitosamente!', 'success');
  };

  // Obtener meses disponibles
  const availableMonths = useMemo(() => {
    const months = new Set();
    transactions.forEach(t => {
      if (t.date) {
        const month = t.date.substring(0, 7);
        months.add(month);
      }
    });
    return Array.from(months).sort().reverse();
  }, [transactions]);

  if (loading) {
    return <div className="loading">Cargando...</div>;
  }

  if (error) {
    return <ErrorPage error={error} onRetry={fetchData} />;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>💰 ClassEnv</h1>
        <div className="header-tabs">
          <button 
            className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            📊 Gastos
          </button>
          <button 
            className={`tab-btn ${activeTab === 'calendar' ? 'active' : ''}`}
            onClick={() => setActiveTab('calendar')}
          >
            📅 Calendario
          </button>
          <button 
            className={`tab-btn ${activeTab === 'notes' ? 'active' : ''}`}
            onClick={() => setActiveTab('notes')}
          >
            📝 Notas
          </button>
          <button 
            className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            👤 Perfil
          </button>
          <button onClick={handleLogout} className="logout-btn">Cerrar Sesión</button>
        </div>
      </header>

      {activeTab === 'dashboard' && (
        <>
          <div className="balance-cards">
            <div className="balance-card income">
              <h4>Ingresos</h4>
              <p>{formatCurrency(filteredBalance.total_income)}</p>
            </div>
            <div className="balance-card outflow">
              <h4>Egresos</h4>
              <p>{formatCurrency(filteredBalance.total_outflow)}</p>
            </div>
            <div className="balance-card expense">
              <h4>Gastos</h4>
              <p>{formatCurrency(filteredBalance.total_expense)}</p>
            </div>
            <div className={`balance-card total ${filteredBalance.balance >= 0 ? 'positive' : 'negative'}`}>
              <h4>Balance</h4>
              <p>{formatCurrency(filteredBalance.balance)}</p>
            </div>
          </div>

          <div className="dashboard-content">
            <div className="form-section">
              <TransactionForm token={token} onTransactionAdded={fetchData} />
            </div>

            <div className="transactions-section">
              <div className="transactions-header">
                <h3>📋 Transacciones ({filteredTransactions.length})</h3>
                <button className="btn-export-pdf" onClick={exportToPDF}>
                  📄 Exportar PDF
                </button>
              </div>
              
              {/* Filtros */}
              <div className="filters-section">
                <div className="search-box">
                  <input
                    type="text"
                    placeholder="Buscar..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                
                <div className="filter-group">
                  <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                    <option value="all">Todos los tipos</option>
                    <option value="ingreso">Ingresos</option>
                    <option value="egreso">Egresos</option>
                    <option value="gasto">Gastos</option>
                  </select>
                </div>
                
                <div className="filter-group">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    placeholder="Desde"
                  />
                </div>
                
                <div className="filter-group">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    placeholder="Hasta"
                  />
                </div>
                
                <select 
                  value="" 
                  onChange={(e) => {
                    if (e.target.value) {
                      setStartDate(e.target.value + '-01');
                      const lastDay = new Date(parseInt(e.target.value.split('-')[0]), parseInt(e.target.value.split('-')[1]), 0);
                      setEndDate(e.target.value + '-' + lastDay.getDate().toString().padStart(2, '0'));
                    }
                  }}
                >
                  <option value="">Seleccionar mes</option>
                  {availableMonths.map(month => (
                    <option key={month} value={month}>
                      {new Date(month + '-01').toLocaleDateString('es-CO', { year: 'numeric', month: 'long' })}
                    </option>
                  ))}
                </select>
                
                <button 
                  className="btn-clear-filters"
                  onClick={() => {
                    setSearchTerm('');
                    setStartDate('');
                    setEndDate('');
                    setFilterType('all');
                  }}
                >
                  ✕ Limpiar
                </button>
              </div>
              
              <div className="transactions-list">
                {filteredTransactions.length === 0 ? (
                  <p className="no-transactions">No hay transacciones con estos filtros</p>
                ) : (
                  filteredTransactions.map(transaction => (
                    <div key={transaction.id} className={`transaction-item ${getTypeClass(transaction.type)}`}>
                      <div className="transaction-info">
                        <span className="transaction-type">{transaction.type}</span>
                        <span className="transaction-category">{transaction.category}</span>
                        <span className="transaction-description">{transaction.description}</span>
                        <span className="transaction-date">{transaction.date}</span>
                      </div>
                      <div className="transaction-amount">
                        <span className={transaction.type === 'ingreso' ? 'positive' : 'negative'}>
                          {transaction.type === 'ingreso' ? '+' : '-'}{formatCurrency(transaction.amount)}
                        </span>
                        <button 
                          className="delete-btn"
                          onClick={() => handleDelete(transaction.id)}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'calendar' && (
        <Calendar token={token} />
      )}

      {activeTab === 'notes' && (
        <Notes token={token} />
      )}

      {activeTab === 'profile' && (
        <Profile token={token} user={user} />
      )}
    </div>
  );
}

export default Dashboard;
