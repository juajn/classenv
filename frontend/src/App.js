import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { ToastProvider } from './components/Toast';
import './App.css';

function App() {
  const [token, setToken] = useState(null);

  useEffect(() => {
    // Verificar si hay un token guardado
    const savedToken = localStorage.getItem('firebaseToken');
    if (savedToken) {
      setToken(savedToken);
    }
  }, []);

  const handleLogin = (newToken) => {
    localStorage.setItem('firebaseToken', newToken);
    setToken(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('firebaseToken');
    setToken(null);
  };

  return (
    <ToastProvider>
      <div className="App">
        {token ? (
          <Dashboard token={token} onLogout={handleLogout} />
        ) : (
          <Login onLogin={handleLogin} />
        )}
      </div>
    </ToastProvider>
  );
}

export default App;
