// ── Estado ──
let eventos = JSON.parse(localStorage.getItem('eventos') || '[]');
let editandoId = null;

// Fecha por defecto hoy
document.getElementById('inputFecha').value = new Date().toISOString().split('T')[0];

// ── Guardar / Editar evento ──
function guardarEvento() {
  const titulo = document.getElementById('inputTitulo');
  const fecha = document.getElementById('inputFecha');
  const hora = document.getElementById('inputHora');
  const desc = document.getElementById('inputDesc');
  const cat = document.getElementById('inputCat');
  const errorEl = document.getElementById('formError');

  titulo.classList.remove('error');
  fecha.classList.remove('error');
  errorEl.textContent = '';

  let valido = true;
  if (!titulo.value.trim()) { titulo.classList.add('error'); valido = false; }
  if (!fecha.value) { fecha.classList.add('error'); valido = false; }
  if (!valido) { errorEl.textContent = '⚠ Completá los campos obligatorios.'; return; }

  if (editandoId !== null) {
    // Editar existente
    const idx = eventos.findIndex(e => e.id === editandoId);
    if (idx !== -1) {
      eventos[idx] = {
        ...eventos[idx],
        titulo: titulo.value.trim(),
        fecha: fecha.value,
        hora: hora.value,
        descripcion: desc.value.trim(),
        categoria: cat.value,
      };
    }
    cancelarEdicion();
  } else {
    // Crear nuevo
    const nuevoEvento = {
      id: Date.now(),
      titulo: titulo.value.trim(),
      fecha: fecha.value,
      hora: hora.value,
      descripcion: desc.value.trim(),
      categoria: cat.value,
    };
    eventos.push(nuevoEvento);
  }

  guardarLS();
  limpiarFormulario();
  renderEventos();
}

// ── Editar ──
function editarEvento(id) {
  const ev = eventos.find(e => e.id === id);
  if (!ev) return;

  editandoId = id;
  document.getElementById('inputTitulo').value = ev.titulo;
  document.getElementById('inputFecha').value = ev.fecha;
  document.getElementById('inputHora').value = ev.hora || '';
  document.getElementById('inputDesc').value = ev.descripcion || '';
  document.getElementById('inputCat').value = ev.categoria;
  document.getElementById('formTitulo').textContent = '✏ Editar Evento';
  document.getElementById('btnCancelar').style.display = 'flex';

  document.querySelector('.sidebar').scrollTop = 0;
}

function cancelarEdicion() {
  editandoId = null;
  limpiarFormulario();
  document.getElementById('formTitulo').textContent = 'Nuevo Evento';
  document.getElementById('btnCancelar').style.display = 'none';
}

// ── Eliminar ──
function eliminarEvento(id) {
  if (!confirm('¿Eliminar este evento?')) return;
  eventos = eventos.filter(e => e.id !== id);
  guardarLS();
  renderEventos();
}

// ── Persistencia ──
function guardarLS() {
  localStorage.setItem('eventos', JSON.stringify(eventos));
}

function limpiarFormulario() {
  document.getElementById('inputTitulo').value = '';
  document.getElementById('inputFecha').value = new Date().toISOString().split('T')[0];
  document.getElementById('inputHora').value = '';
  document.getElementById('inputDesc').value = '';
  document.getElementById('inputCat').value = 'trabajo';
  document.getElementById('formError').textContent = '';
}

// ── Filtros ──
function getFiltrados() {
  const texto = document.getElementById('filtroTexto').value.toLowerCase();
  const desde = document.getElementById('filtroDesde').value;
  const hasta = document.getElementById('filtroHasta').value;
  const cat = document.getElementById('filtroCat').value;

  // Validar rango
  if (desde && hasta && desde > hasta) {
    document.getElementById('formError').textContent = '⚠ "Desde" no puede ser mayor que "Hasta".';
  } else {
    document.getElementById('formError').textContent = '';
  }

  return eventos.filter(ev => {
    const coincideTexto = ev.titulo.toLowerCase().includes(texto) ||
      (ev.descripcion || '').toLowerCase().includes(texto);
    const coincideDesde = !desde || ev.fecha >= desde;
    const coincideHasta = !hasta || ev.fecha <= hasta;
    const coincideCat = !cat || ev.categoria === cat;
    return coincideTexto && coincideDesde && coincideHasta && coincideCat;
  });
}

function limpiarFiltros() {
  document.getElementById('filtroTexto').value = '';
  document.getElementById('filtroDesde').value = '';
  document.getElementById('filtroHasta').value = '';
  document.getElementById('filtroCat').value = '';
  renderEventos();
}

// ── Render ──
function renderEventos() {
  const container = document.getElementById('eventosContainer');
  const emptyMsg = document.getElementById('emptyMsg');
  container.innerHTML = '';

  const filtrados = getFiltrados();

  // Ordenar por fecha y hora
  filtrados.sort((a, b) => {
    if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha);
    return (a.hora || '').localeCompare(b.hora || '');
  });

  // Actualizar resumen
  const hoyStr = new Date().toISOString().split('T')[0];
  const hoy = filtrados.filter(e => e.fecha === hoyStr).length;
  document.getElementById('resumen').textContent =
    `${filtrados.length} evento(s) encontrado(s)${hoy > 0 ? ` · ${hoy} hoy` : ''}`;

  if (filtrados.length === 0) {
    emptyMsg.style.display = 'block';
    return;
  }
  emptyMsg.style.display = 'none';

  // Agrupar por fecha
  const grupos = {};
  filtrados.forEach(ev => {
    if (!grupos[ev.fecha]) grupos[ev.fecha] = [];
    grupos[ev.fecha].push(ev);
  });

  const catEmoji = { trabajo:'💼', personal:'👤', estudio:'📚', salud:'🏥', social:'🎉' };

  Object.keys(grupos).sort().forEach(fecha => {
    const [y, m, d] = fecha.split('-');
    const label = new Date(fecha + 'T12:00:00').toLocaleDateString('es-PY', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    const grupo = document.createElement('div');
    grupo.className = 'grupo-fecha';

    const h4 = document.createElement('h4');
    h4.textContent = label.charAt(0).toUpperCase() + label.slice(1);
    grupo.appendChild(h4);

    grupos[fecha].forEach(ev => {
      const card = document.createElement('div');
      card.className = `evento-card cat-${ev.categoria}`;

      card.innerHTML = `
        <div class="evento-hora">${ev.hora || '——'}</div>
        <div class="evento-body">
          <div class="evento-titulo">${ev.titulo}</div>
          ${ev.descripcion ? `<div class="evento-desc">${ev.descripcion}</div>` : ''}
          <span class="evento-cat">${catEmoji[ev.categoria] || ''} ${ev.categoria}</span>
        </div>
        <div class="evento-acciones no-print">
          <button class="btn-ev edit" onclick="editarEvento(${ev.id})">✏</button>
          <button class="btn-ev del" onclick="eliminarEvento(${ev.id})">✕</button>
        </div>
      `;
      grupo.appendChild(card);
    });

    container.appendChild(grupo);
  });
}

function exportarPDF() {
  window.print();
}

// ── Datos de ejemplo si está vacío ──
if (eventos.length === 0) {
  const hoy = new Date().toISOString().split('T')[0];
  const manana = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  eventos = [
    { id: 1, titulo: 'Entrega Trabajo Práctico', fecha: hoy, hora: '08:00', descripcion: 'Subir a GitHub Pages', categoria: 'estudio' },
    { id: 2, titulo: 'Clase de Programación Web', fecha: hoy, hora: '14:00', descripcion: 'Tema: JavaScript avanzado', categoria: 'estudio' },
    { id: 3, titulo: 'Reunión de equipo', fecha: manana, hora: '10:00', descripcion: 'Planificación sprint', categoria: 'trabajo' },
    { id: 4, titulo: 'Consulta médica', fecha: manana, hora: '15:30', descripcion: '', categoria: 'salud' },
  ];
  guardarLS();
}

// ── Iniciar ──
renderEventos();
