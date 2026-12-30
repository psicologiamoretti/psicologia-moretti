// Datos compartidos: entrada con Discord, carga y guardado en Supabase.
// Los permisos de verdad están en la base de datos (base.sql); aquí solo se pide y se envía.
const nube = (() => {
  if (!NUBE.url) return null;
  // Limpia de la dirección el error que devuelve Discord al cancelar, antes de que lo lea el menú
  const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
  const fallo = q.get('error') || h.get('error'); if (fallo) history.replaceState(null, '', location.pathname + '#entrar');
  const sb = supabase.createClient(NUBE.url, NUBE.clave, { auth: { flowType: 'pkce' } });
  const da = async p => { const { data, error } = await p; if (error) throw error; return data; };
  // Cada tabla se convierte en una lista de filas { id, ... } a partir de los datos de la web, y al revés
  const TABLAS = {
    equipo: { de: db => db.equipo.map(({ id, rango, discord, ...datos }) => ({ id, rango, discord, datos })), a: (db, f) => { db.equipo = f.map(x => ({ ...x.datos, id: x.id, rango: x.rango, discord: x.discord })).sort((a, b) => Object.keys(RANGO_ORDEN).indexOf(a.rango) - Object.keys(RANGO_ORDEN).indexOf(b.rango) || a.nombre.localeCompare(b.nombre)); } },
    rangos: { de: db => Object.entries(db.permisos).map(([id, permisos]) => ({ id, permisos })), a: (db, f) => { db.permisos = Object.fromEntries(f.map(x => [x.id, x.permisos])); }, fijo: 1 },
    ajustes: { de: db => [{ id: 'empresa', datos: { clinica: db.ficha.clinica } }, { id: 'estado', datos: { abierto: db.abierto } }], a: (db, f) => { for (const x of f) if (x.id === 'empresa') db.ficha.clinica = x.datos.clinica; else db.abierto = x.datos.abierto; }, fijo: 1 },
    documentos: { de: db => db.docs.map(({ id, tipo, ...datos }) => ({ id, tipo, datos })), a: (db, f) => { db.docs = f.map(x => ({ ...x.datos, id: x.id, tipo: x.tipo })).sort((a, b) => b.creado.localeCompare(a.creado)); } },
    citas: { de: db => db.citas.map(({ id, ...datos }) => ({ id, datos })), a: (db, f) => { db.citas = f.map(x => ({ ...x.datos, id: x.id })); } },
    solicitudes: { de: db => db.solicitudes.map(({ id, creada, ...datos }) => ({ id, datos, creada })), a: (db, f) => { db.solicitudes = f.map(x => ({ ...x.datos, id: x.id, creada: x.creada })); } }
  };
  const RANGO_ORDEN = { jefatura: 1, subjefatura: 1, psicologo: 1, practicas: 1, recepcion: 1 };
  const orden = v => v && typeof v === 'object' ? Array.isArray(v) ? v.map(orden) : Object.fromEntries(Object.keys(v).sort().map(k => [k, orden(v[k])])) : v;
  const huella = x => JSON.stringify(orden(x));
  let visto = {}, version = -1, numero = 0, cola = Promise.resolve(), pendientes = 0, reloj;
  const apunta = db => { for (const t in TABLAS) visto[t] = new Map(TABLAS[t].de(db).map(f => [f.id, huella(f)])); };
  async function todas(t) { const r = []; for (;;) { const l = await da(sb.from(t).select('*').order('id').range(r.length, r.length + 999)); r.push(...l); if (l.length < 1000) return r; } }
  const leeVersion = async () => (await da(sb.from('cambios').select('n').single())).n;
  async function carga(db) {
    const v = await leeVersion(), f = await Promise.all(Object.keys(TABLAS).map(todas));
    Object.values(TABLAS).forEach((T, i) => T.a(db, f[i])); apunta(db); version = v;
  }
  // Compara con lo último visto y envía solo lo que ha cambiado
  function envia(db, alFallar) {
    const ops = [];
    for (const t in TABLAS) {
      const antes = visto[t], ahora = new Map(TABLAS[t].de(db).map(f => [f.id, f]));
      for (const [id, f] of ahora) { const h = huella(f); if (!antes.has(id)) ops.push(() => da(sb.from(t).insert(f))); else if (antes.get(id) !== h) ops.push(async () => { const { id: _, ...c } = f, r = await da(sb.from(t).update(c).eq('id', id).select('id')); if (!r.length) throw Error('Sin permiso o ya borrado'); }); }
      if (!TABLAS[t].fijo) for (const id of antes.keys()) if (!ahora.has(id)) ops.push(() => da(sb.from(t).delete().eq('id', id)));
    }
    if (!ops.length) return; apunta(db);
    // Se copia lo que hay ahora: la web puede seguir cambiando mientras se envía
    pendientes++; cola = cola.then(async () => { try { for (const o of ops) await o(); } catch (e) { console.warn(e); await alFallar(e); } finally { pendientes--; } });
  }
  return {
    fallo, carga, envia,
    entrar: () => sb.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: location.origin + location.pathname } }),
    salir: () => cola.then(() => sb.auth.signOut({ scope: 'local' })),
    empresa: async () => (await da(sb.from('ajustes').select('datos').eq('id', 'empresa').single())).datos.clinica,
    // null: sin sesión. { id: null }: ha entrado con un Discord que no es del equipo
    async quien() { const s = (await sb.auth.getSession()).data.session; if (!s) return null; const id = await da(sb.rpc('mi_id')); return { id, discord: s.user.identities?.find(i => i.provider === 'discord')?.id || s.user.user_metadata?.provider_id || '' }; },
    pedir: s => da(sb.rpc('pedir_cita', { nombre: s.nombre, tel: s.tel, servicio: s.servicio, dia: s.dia, franja: s.franja, discord: s.discord, motivo: s.motivo })),
    // Número del próximo documento. Se guarda en el navegador para no gastar uno en cada entrada
    reserva: async () => { numero = +localStorage.getItem('gabinete.numero') || await da(sb.rpc('siguiente_numero')); localStorage.setItem('gabinete.numero', numero); },
    toma: () => { const n = numero; numero = 0; localStorage.removeItem('gabinete.numero'); nube.reserva().catch(() => {}); return n || Date.now() % 1e6; },
    // Mira cada 20 segundos si alguien del equipo ha cambiado algo
    vigila(db, alCambiar) { clearInterval(reloj); reloj = setInterval(async () => { if (document.hidden || pendientes) return; try { const v = await leeVersion(); if (v === version || pendientes) return; await cola; await carga(db); alCambiar(); } catch {} }, 20000); },
    para: () => clearInterval(reloj)
  };
})();
