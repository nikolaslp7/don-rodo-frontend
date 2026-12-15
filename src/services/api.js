export const API_BASE_URL = 'http://localhost/donrodo-api/api';

function getStoredUser() {
  try {
    const raw = localStorage.getItem('donrodo_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getAuthHeaders() {
  const user = getStoredUser();
  const headers = {
    'Content-Type': 'application/json',
  };
  if (user?.id_usuario) {
    headers['X-User-Id'] = String(user.id_usuario);
  }
  if (user?.rol) {
    headers['X-User-Role'] = String(user.rol);
  }
  return headers;
}

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Respuesta inválida del servidor (${response.status}). Verifica que Apache y MySQL estén activos.`);
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Error del servidor (HTTP ${response.status})`);
  }

  return data;
}

export const api = {
  // Autenticación
  login: (usuario, password) =>
    request('login.php', {
      method: 'POST',
      body: JSON.stringify({ usuario, password }),
    }),

  // Pedidos
  getPedidos: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.fecha) qs.set('fecha', params.fecha);
    if (params.mes) qs.set('mes', params.mes);
    if (params.id_usuario) qs.set('id_usuario', String(params.id_usuario));
    if (params.estado) qs.set('estado', params.estado);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`pedidos.php${query}`);
  },

  createPedido: ({ mesa, id_usuario, items }) =>
    request('pedidos.php', {
      method: 'POST',
      body: JSON.stringify({ mesa, id_usuario, items }),
    }),

  updatePedidoEstado: (id_pedido, estado_pedido) =>
    request('pedidos.php', {
      method: 'PUT',
      body: JSON.stringify({ id_pedido, estado_pedido }),
    }),

  updatePedidosEstadoBatch: (ids, estado_pedido) =>
    request('pedidos.php', {
      method: 'PUT',
      body: JSON.stringify({ ids, estado_pedido }),
    }),

  // Incidencias / Anulaciones
  getIncidencias: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.fecha) qs.set('fecha', params.fecha);
    if (params.mes) qs.set('mes', params.mes);
    if (params.id_usuario) qs.set('id_usuario', String(params.id_usuario));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`incidencias.php${query}`);
  },

  createIncidencia: (payload) =>
    request('incidencias.php', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Platos
  getPlatos: (soloActivos = false) =>
    request(`platos.php${soloActivos ? '?activos=1' : ''}`),

  createPlato: (plato) =>
    request('platos.php', {
      method: 'POST',
      body: JSON.stringify(plato),
    }),

  updatePlato: (plato) =>
    request('platos.php', {
      method: 'PUT',
      body: JSON.stringify(plato),
    }),

  deletePlato: (id_plato) =>
    request(`platos.php?id_plato=${encodeURIComponent(id_plato)}`, {
      method: 'DELETE',
    }),

  // Usuarios (Solo Admin)
  getUsuarios: () => request('usuarios.php'),

  createUsuario: (usuario) =>
    request('usuarios.php', {
      method: 'POST',
      body: JSON.stringify(usuario),
    }),

  updateUsuario: (usuario) =>
    request('usuarios.php', {
      method: 'PUT',
      body: JSON.stringify(usuario),
    }),

  deleteUsuario: (id_usuario) =>
    request(`usuarios.php?id_usuario=${encodeURIComponent(id_usuario)}`, {
      method: 'DELETE',
    }),

  // Backup SQL (Solo Admin)
  downloadBackupSql: async () => {
    const user = getStoredUser();
    const qs = user?.id_usuario ? `?admin_id=${encodeURIComponent(user.id_usuario)}` : '';
    const response = await fetch(`${API_BASE_URL}/backup.php${qs}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      let msg = `Error al descargar respaldo (HTTP ${response.status})`;
      try {
        const err = await response.json();
        if (err?.message) msg = err.message;
      } catch {
        // ignore parse error
      }
      throw new Error(msg);
    }

    const disposition = response.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match ? match[1] : `backup_bd_donrodo_${new Date().toISOString().slice(0, 10)}.sql`;

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return filename;
  },
};
