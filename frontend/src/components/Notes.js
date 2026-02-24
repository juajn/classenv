import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import { useToast } from './Toast';
import './Notes.css';

function Notes({ token }) {
  const [notes, setNotes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newNote, setNewNote] = useState({
    title: '',
    content: '',
    category: 'General'
  });
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const { addToast } = useToast();

  const categories = ['General', 'Finanzas', 'Trabajo', 'Personal', 'Ideas'];

  const fetchNotes = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/notes', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotes(res.data);
    } catch (err) {
      console.error('Error fetching notes:', err);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(
        'http://localhost:5000/api/notes',
        newNote,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowForm(false);
      setNewNote({ title: '', content: '', category: 'General' });
      fetchNotes();
      addToast('Nota creada exitosamente!', 'success');
    } catch (err) {
      console.error('Error creating note:', err);
      addToast('Error al crear la nota', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/notes/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchNotes();
      addToast('Nota eliminada', 'info');
    } catch (err) {
      console.error('Error deleting note:', err);
      addToast('Error al eliminar la nota', 'error');
    }
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);
    
    // Header with gradient effect (simulated with rectangle)
    doc.setFillColor(102, 126, 234);
    doc.rect(0, 0, pageWidth, 45, 'F');
    
    // Title
    doc.setFontSize(28);
    doc.setTextColor(255, 255, 255);
    doc.text('Mis Notas', pageWidth / 2, 25, { align: 'center' });
    
    // Date
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255, 0.8);
    const dateText = `Exportado: ${new Date().toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`;
    doc.text(dateText, pageWidth / 2, 38, { align: 'center' });
    
    // Stats bar
    doc.setFillColor(245, 247, 250);
    doc.rect(0, 45, pageWidth, 20, 'F');
    doc.setFontSize(12);
    doc.setTextColor(100);
    const totalNotes = filteredNotes.length;
    const totalWords = filteredNotes.reduce((acc, note) => acc + (note.content?.split(' ').length || 0), 0);
    doc.text(`Total de notas: ${totalNotes}  |  Palabras: ${totalWords}`, pageWidth / 2, 60, { align: 'center' });
    
    let yPos = 75;
    
    // Group notes by category
    const groupedNotes = filteredNotes.reduce((acc, note) => {
      if (!acc[note.category]) acc[note.category] = [];
      acc[note.category].push(note);
      return acc;
    }, {});
    
    Object.entries(groupedNotes).forEach(([category, categoryNotes], catIndex) => {
      // Category header
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }
      
      // Category badge
      const categoryColors = {
        'General': [102, 126, 234],
        'Finanzas': [52, 168, 83],
        'Trabajo': [66, 133, 244],
        'Personal': [234, 67, 53],
        'Ideas': [251, 188, 5]
      };
      const [r, g, b] = categoryColors[category] || [102, 126, 234];
      
      doc.setFillColor(r, g, b);
      doc.roundedRect(margin, yPos - 6, 50, 10, 2, 2, 'F');
      doc.setFontSize(10);
      doc.setTextColor(255, 255, 255);
      doc.text(category, margin + 5, yPos + 1);
      yPos += 15;
      
      categoryNotes.forEach((note, index) => {
        // Check if we need a new page
        if (yPos > 270) {
          doc.addPage();
          yPos = 20;
        }
        
        // Note card border
        doc.setDrawColor(230, 230, 230);
        doc.roundedRect(margin, yPos - 5, contentWidth, 0, 0, 0);
        
        // Note number
        doc.setFontSize(10);
        doc.setTextColor(150);
        const noteNum = `${catIndex + 1}.${index + 1}`;
        doc.text(noteNum, margin, yPos);
        
        // Note title
        doc.setFontSize(14);
        doc.setTextColor(40);
        doc.setFont(undefined, 'bold');
        doc.text(note.title, margin + 10, yPos);
        doc.setFont(undefined, 'normal');
        yPos += 8;
        
        // Note content
        doc.setFontSize(11);
        doc.setTextColor(80);
        const contentLines = doc.splitTextToSize(note.content || '', contentWidth - 10);
        doc.text(contentLines, margin + 10, yPos);
        yPos += contentLines.length * 6 + 12;
        
        // Date
        if (note.created_at) {
          doc.setFontSize(9);
          doc.setTextColor(150);
          const noteDate = new Date(note.created_at).toLocaleDateString('es-CO', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          });
          doc.text(`Creado: ${noteDate}`, margin + 10, yPos);
          yPos += 8;
        }
        
        // Separator line
        doc.setDrawColor(240, 240, 240);
        doc.line(margin + 10, yPos - 5, margin + contentWidth, yPos - 5);
        yPos += 5;
      });
      
      yPos += 10;
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text(
        `Página ${i} de ${pageCount}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      );
    }
    
    doc.save('mis-notas.pdf');
    addToast('PDF exportado exitosamente!', 'success');
  };

  const filteredNotes = filter === 'all' 
    ? notes 
    : notes.filter(note => note.category === filter);

  return (
    <div className="notes-container">
      <div className="notes-header">
        <h2>📝 Mis Notas</h2>
        <div className="notes-actions">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="filter-select">
            <option value="all">Todas las categorías</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <button className="btn-export-pdf" onClick={exportToPDF} disabled={notes.length === 0}>
            📄 Exportar PDF
          </button>
          <button className="btn-add-note" onClick={() => setShowForm(!showForm)}>
            {showForm ? '✕ Cancelar' : '+ Nueva Nota'}
          </button>
        </div>
      </div>

      {showForm && (
        <form className="note-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Título de la nota"
            value={newNote.title}
            onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
            required
          />
          <select
            value={newNote.category}
            onChange={(e) => setNewNote({ ...newNote, category: e.target.value })}
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <textarea
            placeholder="Contenido de la nota..."
            value={newNote.content}
            onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
            rows={5}
            required
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Guardando...' : '💾 Guardar Nota'}
          </button>
        </form>
      )}

      <div className="notes-grid">
        {filteredNotes.length === 0 ? (
          <div className="no-notes">
            <p>📭 No hay notas aún</p>
            <p>Crea tu primera nota haciendo clic en "Nueva Nota"</p>
          </div>
        ) : (
          filteredNotes.map(note => (
            <div key={note.id} className="note-card">
              <div className="note-header">
                <h3>{note.title}</h3>
                <button className="btn-delete-note" onClick={() => handleDelete(note.id)}>
                  ×
                </button>
              </div>
              <span className="note-category">{note.category}</span>
              <p className="note-content">{note.content}</p>
              <span className="note-date">
                {note.created_at ? new Date(note.created_at).toLocaleDateString('es-CO') : 'Sin fecha'}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Notes;
