/* ============================================================
   CENTRAL · REMISERÍA — Lógica de la aplicación
   - Datos guardados en localStorage (no requiere backend)
   - Finalizados se limpian automáticamente al cambiar de día
   ============================================================ */

(() => {
  'use strict';

  // ---------- Claves de almacenamiento ----------
  const KEYS = {
    pedidos: 'remis.pedidos.v1',
    choferes: 'remis.choferes.v1',
    finalizados: 'remis.finalizados.v1',
    fecha: 'remis.fecha.v1',
  };

  // ---------- Estado ----------
  let state = {
    pedidos: load(KEYS.pedidos, []),
    choferes: load(KEYS.choferes, []),
    finalizados: load(KEYS.finalizados, []),
  };

  // Si cambió el día, vaciamos finalizados para arrancar limpio
  (function rolloverDiario() {
    const hoy = new Date().toISOString().slice(0, 10);
    const ultima = localStorage.getItem(KEYS.fecha);
    if (ultima !== hoy) {
      state.finalizados = [];
      save(KEYS.finalizados, state.finalizados);
      localStorage.setItem(KEYS.fecha, hoy);
    }
  })();

  // ---------- Helpers de persistencia ----------
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.warn('No pude leer', key, e);
      return fallback;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('No pude guardar', key, e);
      toast('Error al guardar', true);
    }
  }

  // ---------- Utilidades ----------
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const formatoHora = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  };

  const escape = (str) =>
    String(str || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));

  // ---------- Toast de feedback ----------
  const toastEl = document.getElementById('toast');
  let toastTimer;
  function toast(msg, isError = false) {
    toastEl.textContent = msg;
    toastEl.style.background = isError ? 'var(--accent)' : 'var(--ink)';
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // ---------- Reloj y fecha ----------
  function actualizarReloj() {
    const ahora = new Date();
    document.getElementById('clock').textContent = ahora.toLocaleTimeString('es-AR', {
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    document.getElementById('date').textContent = ahora.toLocaleDateString('es-AR', {
      weekday: 'long', day: 'numeric', month: 'long',
    });
  }
  actualizarReloj();
  setInterval(actualizarReloj, 1000);

  // ============================================================
   // RENDER — PEDIDOS
   // ============================================================
  const pedidosList = document.getElementById('pedidos-list');
  const pedidosCount = document.getElementById('pedidos-count');

  function renderPedidos() {
    pedidosList.innerHTML = '';
    const activos = state.pedidos;

    pedidosCount.textContent = `${activos.length} activo${activos.length === 1 ? '' : 's'}`;

    if (activos.length === 0) {
      pedidosList.innerHTML = '<div class="empty">Sin pedidos activos</div>';
      return;
    }

    // Más nuevos arriba
    [...activos].reverse().forEach((p) => {
      pedidosList.appendChild(crearPedidoEl(p));
    });
  }

  function crearPedidoEl(p) {
    const el = document.createElement('article');
    el.className = 'pedido' + (p.choferId ? ' asignado' : '');
    el.setAttribute('role', 'listitem');
    el.dataset.id = p.id;

    const chofer = p.choferId ? state.choferes.find((c) => c.id === p.choferId) : null;

    const infoLines = [`<div class="line"><strong>📍</strong> <strong>${escape(p.direccion)}</strong></div>`];
    if (p.telefono) infoLines.push(`<div class="line tel">☎ ${escape(p.telefono)}</div>`);
    if (p.observaciones) infoLines.push(`<div class="line">✎ <em>${escape(p.observaciones)}</em></div>`);

    // Acciones: asignar (si pendiente) o finalizar (si asignado)
    let accionesHTML = '';
    if (!p.choferId) {
      const disponibles = state.choferes.filter((c) => !c.ocupado);
      if (disponibles.length > 0) {
        const opts = disponibles
          .map((c) => `<option value="${c.id}">${escape(c.nombre)} · Móvil ${escape(c.movil)}</option>`)
          .join('');
        accionesHTML = `
          <select class="chofer-select" data-action="select" aria-label="Elegir chofer">
            <option value="">Asignar chofer…</option>${opts}
          </select>
          <button class="btn-assign" data-action="asignar" disabled>Asignar</button>
          <button class="btn-delete" data-action="eliminar" title="Eliminar pedido">✕</button>
        `;
      } else {
        accionesHTML = `
          <div class="asignacion-info" style="background: var(--amber-soft); color: var(--amber);">
            Sin choferes disponibles
          </div>
          <button class="btn-delete" data-action="eliminar" title="Eliminar pedido">✕</button>
        `;
      }
    } else {
      accionesHTML = `
        <div class="asignacion-info">
          <span class="movil-badge">Móvil ${escape(chofer ? chofer.movil : '?')}</span>
          <span><strong>${escape(chofer ? chofer.nombre : 'Chofer eliminado')}</strong> en camino</span>
        </div>
        <button class="btn-finalize" data-action="finalizar">Finalizar</button>
      `;
    }

    el.innerHTML = `
      <div class="pedido-top">
        <h3 class="pedido-cliente">${escape(p.cliente)}</h3>
        <span class="pedido-hora">${formatoHora(p.createdAt)}</span>
      </div>
      <div class="pedido-info">${infoLines.join('')}</div>
      <div class="pedido-actions">${accionesHTML}</div>
    `;

    // Wire de eventos
    const select = el.querySelector('[data-action="select"]');
    const btnAsignar = el.querySelector('[data-action="asignar"]');
    if (select && btnAsignar) {
      select.addEventListener('change', () => { btnAsignar.disabled = !select.value; });
      btnAsignar.addEventListener('click', () => asignarChofer(p.id, select.value));
    }

    const btnFinalizar = el.querySelector('[data-action="finalizar"]');
    if (btnFinalizar) btnFinalizar.addEventListener('click', () => finalizarPedido(p.id));

    const btnEliminar = el.querySelector('[data-action="eliminar"]');
    if (btnEliminar) btnEliminar.addEventListener('click', () => eliminarPedido(p.id));

    return el;
  }

  // ============================================================
   // RENDER — CHOFERES
   // ============================================================
  const choferesList = document.getElementById('choferes-list');
  const disponiblesCount = document.getElementById('disponibles-count');

  function renderChoferes() {
    choferesList.innerHTML = '';

    const disponibles = state.choferes.filter((c) => !c.ocupado).length;
    disponiblesCount.textContent = `${disponibles} disponible${disponibles === 1 ? '' : 's'}`;

    if (state.choferes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'chofer-empty';
      empty.textContent = 'Todavía no hay choferes cargados';
      choferesList.appendChild(empty);
      return;
    }

    // Disponibles primero
    const ordenados = [...state.choferes].sort((a, b) => {
      if (a.ocupado !== b.ocupado) return a.ocupado ? 1 : -1;
      return a.nombre.localeCompare(b.nombre, 'es');
    });

    ordenados.forEach((c) => choferesList.appendChild(crearChoferEl(c)));
  }

  function crearChoferEl(c) {
    const el = document.createElement('li');
    el.className = 'chofer' + (c.ocupado ? ' ocupado' : '');
    el.innerHTML = `
      <span class="chofer-status" aria-hidden="true"></span>
      <div class="chofer-info">
        <div class="chofer-nombre">${escape(c.nombre)}</div>
        <div class="chofer-meta">
          Móvil ${escape(c.movil)}
          ${c.ocupado ? '<span class="ocupado-tag">· en viaje</span>' : ''}
        </div>
      </div>
      <button class="chofer-remove" data-action="eliminar-chofer" title="Quitar chofer" aria-label="Quitar">×</button>
    `;

    el.querySelector('[data-action="eliminar-chofer"]').addEventListener('click', () => {
      if (c.ocupado) {
        toast('No se puede quitar un chofer en viaje', true);
        return;
      }
      if (confirm(`¿Quitar a ${c.nombre} de la lista?`)) {
        eliminarChofer(c.id);
      }
    });

    return el;
  }

  // ============================================================
   // RENDER — FINALIZADOS
   // ============================================================
  const finalizadosList = document.getElementById('finalizados-list');
  const finalizadosCount = document.getElementById('finalizados-count');

  function renderFinalizados() {
    finalizadosCount.textContent = state.finalizados.length;
    finalizadosList.innerHTML = '';

    if (state.finalizados.length === 0) {
      finalizadosList.innerHTML = '<div class="empty" style="padding: 16px;">Sin viajes finalizados hoy</div>';
      return;
    }

    [...state.finalizados].reverse().forEach((p) => {
      const el = document.createElement('div');
      el.className = 'finalizado-item';
      el.innerHTML = `
        <span class="hora">${formatoHora(p.finalizadoAt || p.createdAt)}</span>
        <span class="nombre">${escape(p.cliente)}</span>
        <span>${escape(p.direccion)}</span>
        <span class="chofer">${escape(p.choferNombre || '—')}</span>
      `;
      finalizadosList.appendChild(el);
    });
  }

  // ============================================================
   // ACCIONES
   // ============================================================
  function crearPedido(data) {
    const pedido = {
      id: uid(),
      cliente: data.cliente.trim(),
      telefono: data.telefono.trim(),
      direccion: data.direccion.trim(),
      observaciones: data.observaciones.trim(),
      choferId: null,
      createdAt: Date.now(),
    };
    state.pedidos.push(pedido);
    save(KEYS.pedidos, state.pedidos);
    renderPedidos();
    toast('Pedido registrado');
  }

  function asignarChofer(pedidoId, choferId) {
    const p = state.pedidos.find((x) => x.id === pedidoId);
    const c = state.choferes.find((x) => x.id === choferId);
    if (!p || !c) return;

    p.choferId = c.id;
    c.ocupado = true;
    save(KEYS.pedidos, state.pedidos);
    save(KEYS.choferes, state.choferes);
    renderPedidos();
    renderChoferes();
    toast(`Asignado a ${c.nombre} (Móvil ${c.movil})`);
  }

  function finalizarPedido(pedidoId) {
    const idx = state.pedidos.findIndex((x) => x.id === pedidoId);
    if (idx === -1) return;

    const p = state.pedidos[idx];
    const c = state.choferes.find((x) => x.id === p.choferId);
    if (c) {
      c.ocupado = false;
    }

    state.finalizados.push({
      ...p,
      choferNombre: c ? `${c.nombre} · M${c.movil}` : '—',
      finalizadoAt: Date.now(),
    });
    state.pedidos.splice(idx, 1);

    save(KEYS.pedidos, state.pedidos);
    save(KEYS.choferes, state.choferes);
    save(KEYS.finalizados, state.finalizados);
    renderPedidos();
    renderChoferes();
    renderFinalizados();
    toast('Viaje finalizado');
  }

  function eliminarPedido(pedidoId) {
    if (!confirm('¿Eliminar este pedido?')) return;
    const p = state.pedidos.find((x) => x.id === pedidoId);
    if (p && p.choferId) {
      const c = state.choferes.find((x) => x.id === p.choferId);
      if (c) c.ocupado = false;
      save(KEYS.choferes, state.choferes);
    }
    state.pedidos = state.pedidos.filter((x) => x.id !== pedidoId);
    save(KEYS.pedidos, state.pedidos);
    renderPedidos();
    renderChoferes();
  }

  function agregarChofer(data) {
    const chofer = {
      id: uid(),
      nombre: data.nombre.trim(),
      movil: data.movil.trim(),
      ocupado: false,
    };
    state.choferes.push(chofer);
    save(KEYS.choferes, state.choferes);
    renderChoferes();
    renderPedidos(); // hay que refrescar selects
    toast(`${chofer.nombre} agregado`);
  }

  function eliminarChofer(choferId) {
    state.choferes = state.choferes.filter((c) => c.id !== choferId);
    save(KEYS.choferes, state.choferes);
    renderChoferes();
    renderPedidos();
  }

  function limpiarFinalizados() {
    if (state.finalizados.length === 0) return;
    if (!confirm('¿Limpiar el historial de viajes finalizados de hoy?')) return;
    state.finalizados = [];
    save(KEYS.finalizados, state.finalizados);
    renderFinalizados();
    toast('Historial limpiado');
  }

  function exportarRespaldo() {
    const payload = {
      exportadoEl: new Date().toISOString(),
      pedidos: state.pedidos,
      choferes: state.choferes,
      finalizados: state.finalizados,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `remiseria-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Respaldo descargado');
  }

  // ============================================================
   // EVENT LISTENERS
   // ============================================================
  document.getElementById('pedido-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
      cliente: fd.get('cliente') || '',
      telefono: fd.get('telefono') || '',
      direccion: fd.get('direccion') || '',
      observaciones: fd.get('observaciones') || '',
    };
    if (!data.cliente.trim() || !data.direccion.trim()) return;
    crearPedido(data);
    e.target.reset();
    e.target.querySelector('[name="cliente"]').focus();
  });

  document.getElementById('chofer-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
      nombre: fd.get('nombre') || '',
      movil: fd.get('movil') || '',
    };
    if (!data.nombre.trim() || !data.movil.trim()) return;
    agregarChofer(data);
    e.target.reset();
    e.target.querySelector('[name="nombre"]').focus();
  });

  document.getElementById('limpiar-finalizados').addEventListener('click', limpiarFinalizados);
  document.getElementById('exportar').addEventListener('click', exportarRespaldo);

  // ============================================================
   // INICIALIZACIÓN
   // ============================================================
  renderPedidos();
  renderChoferes();
  renderFinalizados();
})();
