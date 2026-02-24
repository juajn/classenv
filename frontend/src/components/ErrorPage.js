import React from 'react';
import './ErrorPage.css';

const ErrorPage = ({ error, onRetry }) => {
  return (
    <div className="error-container">
      <div className="error-content">
        <div className="error-icon">⚠️</div>
        <h1 className="error-title">¡Ups! Algo salió mal</h1>
        <p className="error-message">
          {error || 'Ha ocurrido un error inesperado. Por favor, intenta de nuevo.'}
        </p>
        {onRetry && (
          <button className="error-button" onClick={onRetry}>
            🔄 Reintentar
          </button>
        )}
        <div className="error-tips">
          <p>💡 Algunos consejos:</p>
          <ul>
            <li>Verifica tu conexión a internet</li>
            <li>Asegúrate de que el servidor esté corriendo</li>
            <li>Intenta recargar la página</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ErrorPage;
