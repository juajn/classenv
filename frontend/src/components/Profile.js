import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { getAuth, sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useToast } from './Toast';
import './Profile.css';

function Profile({ token, user }) {
  const [formData, setFormData] = useState({
    displayName: '',
    phone: '',
    address: '',
    birthDate: '',
    occupation: '',
    bio: ''
  });
  const [email, setEmail] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showActivityLog, setShowActivityLog] = useState(false);
  const [activityLog, setActivityLog] = useState([]);
  const [userStats, setUserStats] = useState({
    transactions: 0,
    events: 0,
    notes: 0
  });
  const { addToast } = useToast();
  const auth = getAuth();

  // Cargar datos del perfil desde Firestore
  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true);
      
      if (user) {
        setEmail(user.email || '');
        setFormData(prev => ({
          ...prev,
          displayName: user.displayName || ''
        }));
        
        // Cargar desde Firestore
        try {
          const userDocRef = doc(db, 'user_profiles', user.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const data = userDoc.data();
            setFormData(prev => ({
              displayName: data.displayName || user.displayName || '',
              phone: data.phone || '',
              address: data.address || '',
              birthDate: data.birthDate || '',
              occupation: data.occupation || '',
              bio: data.bio || ''
            }));
            console.log('Perfil cargado desde Firestore:', data);
          } else {
            console.log('No existe perfil, se creará uno nuevo');
          }
        } catch (err) {
          console.error('Error cargando perfil:', err);
        }
        
        // Cargar historial desde Firestore
        try {
          const activityDocRef = doc(db, 'user_activity', user.uid);
          const activityDoc = await getDoc(activityDocRef);
          
          if (activityDoc.exists()) {
            setActivityLog(activityDoc.data().activities || []);
          } else {
            // Crear actividad inicial
            const initialActivity = [{
              id: Date.now(),
              action: 'Cuenta creada',
              date: user.metadata?.creationTime || new Date().toISOString(),
              details: 'Usuario registrado en el sistema'
            }];
            setActivityLog(initialActivity);
            await setDoc(activityDocRef, { activities: initialActivity });
          }
        } catch (err) {
          console.error('Error cargando actividad:', err);
        }
      }
      
      setIsLoading(false);
    };

    loadProfile();
    fetchUserStats();
  }, [user]);

  const fetchUserStats = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/user/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUserStats(res.data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const logActivity = async (action, details) => {
    const newActivity = {
      id: Date.now(),
      action,
      date: new Date().toISOString(),
      details
    };
    const updatedLog = [newActivity, ...activityLog];
    setActivityLog(updatedLog);
    
    // Guardar en Firestore
    try {
      const activityDocRef = doc(db, 'user_activity', user.uid);
      await setDoc(activityDocRef, { activities: updatedLog });
    } catch (err) {
      console.error('Error guardando actividad:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    console.log('Guardando datos:', formData);
    
    try {
      // Guardar en Firestore
      const userDocRef = doc(db, 'user_profiles', user.uid);
      await setDoc(userDocRef, {
        ...formData,
        updatedAt: new Date().toISOString()
      });
      console.log('Perfil guardado en Firestore');
      
      setIsEditing(false);
      addToast('Perfil guardado correctamente!', 'success');
      logActivity('Perfil actualizado', 'Datos personales actualizados');
    } catch (err) {
      console.error('Error guardando perfil:', err);
      addToast('Error al guardar: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    // Recargar desde Firestore
    const loadData = async () => {
      try {
        const userDocRef = doc(db, 'user_profiles', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const data = userDoc.data();
          setFormData({
            displayName: data.displayName || user?.displayName || '',
            phone: data.phone || '',
            address: data.address || '',
            birthDate: data.birthDate || '',
            occupation: data.occupation || '',
            bio: data.bio || ''
          });
        }
      } catch (err) {
        console.error('Error recargando datos:', err);
      }
    };
    loadData();
    setIsEditing(false);
  };

  const handleChangePassword = async () => {
    if (!email) return;
    
    setIsSaving(true);
    
    const isGoogleUser = user?.providerData?.[0]?.providerId === 'google.com';
    
    if (isGoogleUser) {
      addToast('Para usuarios de Google, cambia tu contraseña en myaccount.google.com', 'info');
      setShowPasswordModal(false);
      setIsSaving(false);
      return;
    }
    
    try {
      await sendPasswordResetEmail(auth, email);
      addToast('Email de recuperación enviado a ' + email, 'success');
      logActivity('Contraseña', 'Email de recuperación enviado');
      setShowPasswordModal(false);
    } catch (err) {
      console.error('Error:', err);
      addToast('Error: ' + (err.message || 'Error desconocido'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const clearActivityLog = async () => {
    if (window.confirm('¿Borrar historial de actividad?')) {
      setActivityLog([]);
      try {
        const activityDocRef = doc(db, 'user_activity', user.uid);
        await setDoc(activityDocRef, { activities: [] });
        addToast('Historial borrado', 'info');
      } catch (err) {
        console.error('Error:', err);
      }
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm('¿Eliminar todos tus datos? Esta acción no se puede deshacer.')) {
      return;
    }
    
    try {
      await axios.delete('http://localhost:5000/api/user/data', {
        headers: { Authorization: `Bearer ${token}` }
      });
      addToast('Datos eliminados. Ve a firebase.google.com para eliminar la cuenta', 'warning');
    } catch (err) {
      console.error('Error:', err);
      addToast('Error al eliminar datos', 'error');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No disponible';
    const date = new Date(dateString);
    return date.toLocaleString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="profile-container">
        <div className="loading">Cargando perfil...</div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      {/* Modal de Cambio de Contraseña */}
      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>🔑 Cambiar Contraseña</h3>
            <p>Se enviará un enlace a:</p>
            <p className="email-display">{email}</p>
            <p className="modal-hint">
              {user?.providerData?.[0]?.providerId === 'google.com' 
                ? 'Para usuarios de Google, cambia tu contraseña en myaccount.google.com'
                : 'Recibirás un email para crear una nueva contraseña'}
            </p>
            <div className="modal-actions">
              <button 
                className="btn-confirm" 
                onClick={handleChangePassword} 
                disabled={isSaving || user?.providerData?.[0]?.providerId === 'google.com'}
              >
                {isSaving ? 'Enviando...' : 'Enviar Enlace'}
              </button>
              <button 
                className="btn-cancel-modal"
                onClick={() => setShowPasswordModal(false)}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Historial */}
      {showActivityLog && (
        <div className="modal-overlay" onClick={() => setShowActivityLog(false)}>
          <div className="modal-content activity-modal" onClick={e => e.stopPropagation()}>
            <h3>📜 Historial de Actividad</h3>
            <div className="activity-list">
              {activityLog.length === 0 ? (
                <p className="no-activity">No hay actividad</p>
              ) : (
                activityLog.map(activity => (
                  <div key={activity.id} className="activity-item">
                    <div className="activity-header">
                      <span className="activity-action">{activity.action}</span>
                      <span className="activity-date">{formatDate(activity.date)}</span>
                    </div>
                    <p className="activity-details">{activity.details}</p>
                  </div>
                ))
              )}
            </div>
            <div className="modal-actions">
              <button className="btn-clear-log" onClick={clearActivityLog} disabled={activityLog.length === 0}>
                🗑️ Borrar
              </button>
              <button className="btn-cancel-modal" onClick={() => setShowActivityLog(false)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="profile-header">
        <h2>👤 Mi Perfil</h2>
        <span className="saved-info">✓ Tus datos son privados</span>
      </div>

      <div className="profile-card">
        <div className="profile-avatar-section">
          <div className="profile-avatar">
            <span className="avatar-placeholder">
              {formData.displayName ? formData.displayName.charAt(0).toUpperCase() : '?'}
            </span>
          </div>
          <p className="avatar-hint">Foto vinculada a Google</p>
        </div>

        <div className="profile-form">
          <div className="form-row">
            <div className="form-group">
              <label>Nombre Completo</label>
              <input
                type="text"
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                placeholder="Tu nombre"
                disabled={!isEditing}
              />
            </div>
            <div className="form-group">
              <label>Correo</label>
              <input type="email" value={email} disabled className="disabled-input" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Teléfono</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+57 300 123 4567"
                disabled={!isEditing}
              />
            </div>
            <div className="form-group">
              <label>Fecha de Nacimiento</label>
              <input
                type="date"
                name="birthDate"
                value={formData.birthDate}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Dirección</label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Calle 123 #45-67"
              disabled={!isEditing}
            />
          </div>

          <div className="form-group">
            <label>Ocupación</label>
            <input
              type="text"
              name="occupation"
              value={formData.occupation}
              onChange={handleChange}
              placeholder="Tu trabajo"
              disabled={!isEditing}
            />
          </div>

          <div className="form-group">
            <label>Biografía</label>
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Cuéntanos sobre ti..."
              rows={3}
              disabled={!isEditing}
            />
          </div>

          <div className="profile-actions">
            {isEditing ? (
              <>
                <button className="btn-save" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? 'Guardando...' : '💾 Guardar'}
                </button>
                <button className="btn-cancel" onClick={handleCancel}>
                  ✕ Cancelar
                </button>
              </>
            ) : (
              <button className="btn-edit" onClick={() => setIsEditing(true)}>
                ✏️ Editar Perfil
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="profile-stats">
        <h3>📊 Información de Cuenta</h3>
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-icon">📅</span>
            <span className="stat-label">Miembro desde</span>
            <span className="stat-value">
              {user?.metadata?.creationTime 
                ? new Date(user.metadata.creationTime).toLocaleDateString('es-CO', {
                    year: 'numeric', month: 'long', day: 'numeric'
                  })
                : '-'}
            </span>
          </div>
          <div className="stat-card">
            <span className="stat-icon">🔐</span>
            <span className="stat-label">Proveedor</span>
            <span className="stat-value">
              {user?.providerData?.[0]?.providerId === 'google.com' ? 'Google' : 'Email'}
            </span>
          </div>
          <div className="stat-card">
            <span className="stat-icon">✅</span>
            <span className="stat-label">Email</span>
            <span className="stat-value">{user?.emailVerified ? 'Verificado' : 'No verificado'}</span>
          </div>
          <div className="stat-card">
            <span className="stat-icon">🆔</span>
            <span className="stat-label">UID</span>
            <span className="stat-value uid">{user?.uid?.slice(0, 10)}...</span>
          </div>
        </div>
      </div>

      <div className="profile-data-stats">
        <h3>📈 Tus Datos</h3>
        <div className="stats-grid">
          <div className="stat-card data">
            <span className="stat-icon">💰</span>
            <span className="stat-label">Transacciones</span>
            <span className="stat-value">{userStats.transactions || 0}</span>
          </div>
          <div className="stat-card data">
            <span className="stat-icon">📅</span>
            <span className="stat-label">Eventos</span>
            <span className="stat-value">{userStats.events || 0}</span>
          </div>
          <div className="stat-card data">
            <span className="stat-icon">📝</span>
            <span className="stat-label">Notas</span>
            <span className="stat-value">{userStats.notes || 0}</span>
          </div>
        </div>
      </div>

      <div className="profile-security">
        <h3>🔒 Seguridad</h3>
        <div className="security-options">
          <button className="security-btn" onClick={() => setShowPasswordModal(true)}>
            🔑 Cambiar Contraseña
          </button>
          <button className="security-btn" onClick={() => setShowActivityLog(true)}>
            📜 Ver Actividad
          </button>
          <button className="security-btn delete-account" onClick={deleteAccount}>
            🗑️ Eliminar Cuenta
          </button>
        </div>
      </div>
    </div>
  );
}

export default Profile;
