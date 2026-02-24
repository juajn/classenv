import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useToast } from './Toast';
import './Calendar.css';

function Calendar({ token }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: '',
    date: '',
    time: '',
    description: '',
    reminder: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { addToast } = useToast();

  const daysOfWeek = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    
    const days = [];
    
    // Empty cells for days before the first day of the month
    for (let i = 0; i < startingDay; i++) {
      days.push(null);
    }
    
    // Days of the month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    
    return days;
  };

  const formatDate = (day) => {
    if (!day) return '';
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    return `${year}-${month}-${dayStr}`;
  };

  const getEventsForDay = (day) => {
    if (!day) return [];
    const dateStr = formatDate(day);
    return events.filter(event => event.date === dateStr);
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const fetchEvents = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/events', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEvents(res.data);
    } catch (err) {
      console.error('Error fetching events:', err);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await axios.post(
        'http://localhost:5000/api/events',
        newEvent,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowForm(false);
      setNewEvent({ title: '', date: '', time: '', description: '', reminder: false });
      fetchEvents();
      addToast('Evento creado exitosamente!', 'success');
    } catch (err) {
      console.error('Error creating event:', err);
      setError('Error al crear el evento');
      addToast('Error al crear el evento', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/events/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchEvents();
      addToast('Evento eliminado', 'info');
    } catch (err) {
      console.error('Error deleting event:', err);
      addToast('Error al eliminar el evento', 'error');
    }
  };

  const addToGoogleCalendar = (event) => {
    const startDate = event.date.replace(/-/g, '');
    const time = event.time ? event.time.replace(/:/g, '') : '0000';
    const startTime = `${startDate}T${time}00`;
    const endTime = `${startDate}T${parseInt(time) + 100}00`;
    
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${startTime}/${endTime}&details=${encodeURIComponent(event.description || '')}`;
    window.open(url, '_blank');
    addToast('Abriendo Google Calendar...', 'info');
  };

  const days = getDaysInMonth(currentDate);

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <h2>Calendario</h2>
        <button className="btn-add-event" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancelar' : '+ Agregar Evento'}
        </button>
      </div>

      {showForm && (
        <form className="event-form" onSubmit={handleSubmit}>
          <h3>Nuevo Evento</h3>
          {error && <div className="error-message">{error}</div>}
          <input
            type="text"
            placeholder="Título del evento"
            value={newEvent.title}
            onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
            required
          />
          <input
            type="date"
            value={newEvent.date}
            onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
            required
          />
          <input
            type="time"
            value={newEvent.time}
            onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })}
          />
          <textarea
            placeholder="Descripción (opcional)"
            value={newEvent.description}
            onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
          />
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={newEvent.reminder}
              onChange={(e) => setNewEvent({ ...newEvent, reminder: e.target.checked })}
            />
            Recordatorio
          </label>
          <button type="submit" disabled={loading}>
            {loading ? 'Guardando...' : 'Guardar Evento'}
          </button>
        </form>
      )}

      <div className="calendar-navigation">
        <button onClick={prevMonth}>← Mes Anterior</button>
        <h3>{months[currentDate.getMonth()]} {currentDate.getFullYear()}</h3>
        <button onClick={nextMonth}>Mes Siguiente →</button>
      </div>

      <div className="calendar-grid">
        {daysOfWeek.map(day => (
          <div key={day} className="calendar-day-header">{day}</div>
        ))}
        {days.map((day, index) => {
          const dayEvents = getEventsForDay(day);
          return (
            <div key={index} className={`calendar-day ${day ? '' : 'empty'} ${day === new Date().getDate() && currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear() ? 'today' : ''}`}>
              {day && (
                <>
                  <span className="day-number">{day}</span>
                  <div className="day-events">
                    {dayEvents.slice(0, 2).map(event => (
                      <div key={event.id} className="event-item">
                        <span className="event-title">{event.title}</span>
                        <div className="event-actions">
                          <button 
                            className="btn-google-calendar"
                            onClick={() => addToGoogleCalendar(event)}
                            title="Agregar a Google Calendar"
                          >
                            📅
                          </button>
                          <button 
                            className="btn-delete-event"
                            onClick={() => handleDeleteEvent(event.id)}
                            title="Eliminar"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <span className="more-events">+{dayEvents.length - 2} más</span>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="upcoming-events">
        <h3>Próximos Eventos</h3>
        {events
          .filter(e => new Date(e.date) >= new Date())
          .sort((a, b) => new Date(a.date) - new Date(b.date))
          .slice(0, 5)
          .map(event => (
            <div key={event.id} className="upcoming-event">
              <div className="event-info">
                <span className="event-date">{event.date}</span>
                <span className="event-time">{event.time}</span>
                <span className="event-title">{event.title}</span>
              </div>
              <button 
                className="btn-google-calendar"
                onClick={() => addToGoogleCalendar(event)}
              >
                Agregar a Google Calendar
              </button>
            </div>
          ))}
        {events.filter(e => new Date(e.date) >= new Date()).length === 0 && (
          <p className="no-events">No hay eventos próximos</p>
        )}
      </div>
    </div>
  );
}

export default Calendar;
