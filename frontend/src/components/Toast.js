import React, { useEffect, useState } from 'react';
import './Toast.css';

const ToastContext = React.createContext();

export const useToast = () => {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'success', duration = 3000) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type, duration }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <div className="toast-container">
        {toasts.map(toast => (
          <ToastItem key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

const ToastItem = ({ message, type, duration, onClose }) => {
  const [progress, setProgress] = useState(100);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const interval = 50;
    const decrement = (100 / duration) * interval;
    let currentProgress = 100;

    const timer = setInterval(() => {
      if (!isPaused) {
        currentProgress -= decrement;
        setProgress(Math.max(0, currentProgress));

        if (currentProgress <= 0) {
          clearInterval(timer);
          onClose();
        }
      }
    }, interval);

    return () => clearInterval(timer);
  }, [duration, isPaused, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'success': return '✓';
      case 'error': return '✕';
      case 'warning': return '⚠';
      case 'info': return 'ℹ';
      default: return '•';
    }
  };

  const getColor = () => {
    switch (type) {
      case 'success': return '#28a745';
      case 'error': return '#dc3545';
      case 'warning': return '#ffc107';
      case 'info': return '#17a2b8';
      default: return '#667eea';
    }
  };

  return (
    <div
      className={`toast toast-${type}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="toast-icon" style={{ backgroundColor: getColor() }}>
        {getIcon()}
      </div>
      <div className="toast-message">{message}</div>
      <button className="toast-close" onClick={onClose}>×</button>
      <div
        className="toast-progress"
        style={{
          width: `${progress}%`,
          backgroundColor: getColor(),
          animationDuration: `${duration}ms`
        }}
      />
    </div>
  );
};

export default ToastProvider;
