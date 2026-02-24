import React, { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../firebase';
import { useToast } from './Toast';
import './Login.css';

function Login({ onLogin }) {
  const [view, setView] = useState('home');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const { addToast } = useToast();

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await userCredential.user.getIdToken();
      addToast('Bienvenido de nuevo!', 'success');
      onLogin(idToken);
    } catch (err) {
      console.error('Login error:', err);
      if (err.code === 'ERR_NETWORK' || !err.message) {
        setError('No se puede conectar. Verifica tu conexión a internet.');
        addToast('Error de conexión', 'error');
      } else if (err.message.includes('user-not-found')) {
        setError('Usuario no encontrado. Regístrate primero.');
        addToast('Usuario no encontrado', 'error');
      } else if (err.message.includes('wrong-password')) {
        setError('Contraseña incorrecta.');
        addToast('Contraseña incorrecta', 'error');
      } else if (err.message.includes('invalid-email')) {
        setError('Correo electrónico inválido.');
        addToast('Correo inválido', 'error');
      } else {
        setError('Error al iniciar sesión. Intenta de nuevo.');
        addToast('Error al iniciar sesión', 'error');
      }
    }
  };

  const handleEmailRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      addToast('Las contraseñas no coinciden', 'error');
      return;
    }
    
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      addToast('Cuenta creada exitosamente!', 'success');
      setView('login');
      setPassword('');
      setConfirmPassword('');
      setError('');
    } catch (err) {
      console.error('Register error:', err);
      if (err.message.includes('email-already-in-use')) {
        setError('Este correo ya está registrado.');
        addToast('Correo ya registrado', 'error');
      } else if (err.message.includes('weak-password')) {
        setError('La contraseña debe tener al menos 6 caracteres.');
        addToast('Contraseña muy débil', 'error');
      } else if (err.message.includes('invalid-email')) {
        setError('Correo electrónico inválido.');
        addToast('Correo inválido', 'error');
      } else {
        setError('Error al registrarse. Intenta de nuevo.');
        addToast('Error al registrarse', 'error');
      }
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const idToken = await userCredential.user.getIdToken();
      addToast('Bienvenido!', 'success');
      onLogin(idToken);
    } catch (err) {
      console.error('Google login error:', err);
      if (err.code === 'ERR_NETWORK' || !err.message) {
        setError('No se puede conectar con Google. Verifica tu conexión.');
        addToast('Error de conexión con Google', 'error');
      } else {
        setError('Error al iniciar sesión con Google.');
        addToast('Error con Google', 'error');
      }
    }
  };

  return (
    <div className="login-container">
      {view === 'home' && (
        <div className="login-box">
          <h2>Control de Gastos</h2>
          <p className="welcome-text">Bienvenido a tu app de finanzas personales</p>
          <button onClick={() => setView('login')} className="btn-primary">
            Iniciar Sesión
          </button>
          <button onClick={() => setView('register')} className="btn-secondary">
            Registrarse
          </button>
          <p className="divider">o</p>
          <button onClick={handleGoogleLogin} className="btn-google">
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continuar con Google
          </button>
        </div>
      )}

      {view === 'login' && (
        <div className="login-box">
          <h2>Iniciar Sesión</h2>
          {error && <div className="error-message">{error}</div>}
          <form onSubmit={handleEmailLogin}>
            <input
              type="email"
              placeholder="Correo electrónico"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <div className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="toggle-password"
                onMouseDown={() => setShowPassword(true)}
                onMouseUp={() => setShowPassword(false)}
                onMouseLeave={() => setShowPassword(false)}
                onTouchStart={() => setShowPassword(true)}
                onTouchEnd={() => setShowPassword(false)}
              >
                Mostrar
              </button>
            </div>
            <button type="submit" className="btn-primary">
              Iniciar Sesión
            </button>
          </form>
          <button onClick={handleGoogleLogin} className="btn-google">
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continuar con Google
          </button>
          <p className="toggle-mode">
            ¿No tienes cuenta?{' '}
            <button className="link-button" onClick={() => setView('register')}>
              Regístrate
            </button>
          </p>
          <button className="back-button" onClick={() => setView('home')}>
            ← Volver
          </button>
        </div>
      )}

      {view === 'register' && (
        <div className="login-box">
          <h2>Registrarse</h2>
          {error && <div className="error-message">{error}</div>}
          <form onSubmit={handleEmailRegister}>
            <input
              type="email"
              placeholder="Correo electrónico"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <div className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="toggle-password"
                onMouseDown={() => setShowPassword(true)}
                onMouseUp={() => setShowPassword(false)}
                onMouseLeave={() => setShowPassword(false)}
                onTouchStart={() => setShowPassword(true)}
                onTouchEnd={() => setShowPassword(false)}
              >
                Mostrar
              </button>
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Confirmar contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
            <button type="submit" className="btn-primary">
              Registrarse
            </button>
          </form>
          <button onClick={handleGoogleLogin} className="btn-google">
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Registrarse con Google
          </button>
          <p className="toggle-mode">
            ¿Ya tienes cuenta?{' '}
            <button className="link-button" onClick={() => setView('login')}>
              Inicia sesión
            </button>
          </p>
          <button className="back-button" onClick={() => setView('home')}>
            ← Volver
          </button>
        </div>
      )}
    </div>
  );
}

export default Login;
