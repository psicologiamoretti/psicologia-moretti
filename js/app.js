{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- Datos guardados en este navegador ---------- */
const CLAVE = nube ? 'gabinete.nube.v1' : 'gabinete.v1';
const vacio = () => ({ ficha: { clinica: 'Psicología Valentina Moretti', nombre: '', cargo: 'Psicólogo/a', colegiado: '', firma: '' }, docs: [], citas: [], borradores: {}, editando: {}, examen: null, testp: null, abierto: false, menu: {}, equipo: [], yo: '', permisos: {}, aparte: {}, solicitudes: [], n: 0 });
let db = vacio(), avisado = false;
try { db = { ...vacio(), ...JSON.parse(localStorage.getItem(CLAVE) || '{}') }; } catch {}
// Con base de datos, en el navegador solo quedan los borradores y el menú; lo demás viaja a Supabase
const deCasa = () => { const { docs, citas, solicitudes, equipo, permisos, n, sesion, yo, ficha, ...x } = db; return { ...x, yo }; };
let enVivo = false; // hay sesión y los datos están cargados
const guardar = () => { if (enVivo) nube.envia(db, async () => { await nube.carga(db).catch(() => {}); pintar(); aviso('No se ha podido guardar el último cambio. Repítelo.'); }); try { localStorage.setItem(CLAVE, JSON.stringify(nube ? deCasa() : db)); } catch { if (!avisado) { avisado = true; aviso('Este navegador no deja guardar datos. Descarga tus documentos antes de cerrar.'); } } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const dos = n => String(n).padStart(2, '0');
const local = (d = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}`;
const aFecha = s => new Date(s.length === 10 ? s + 'T00:00' : s);
const fFecha = s => s ? aFecha(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const fHora = s => s ? fFecha(s) + ', ' + aFecha(s).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '';
const norm = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

/* ---------- Rangos y permisos ----------
   Sin base de datos, los permisos solo cambian lo que se ve. Con ella, los comprueba también el servidor. */
const PERMISOS = [['consulta', 'Pasar consulta, informes y test de pareja'], ['justif', 'Hacer justificantes y bajas'], ['federal', 'Psicotécnicos, vuelta al servicio y banco de preguntas'], ['clinicos', 'Ver expedientes de pacientes'], ['verfed', 'Ver certificados de agentes federales'], ['agenda', 'Gestionar la agenda'], ['firma', 'Firmar sin visto bueno'], ['visto', 'Dar el visto bueno a otros'], ['borrar', 'Borrar documentos'], ['equipo', 'Añadir y editar al equipo'], ['rangos', 'Cambiar rangos, accesos y ajustes']];
const RANGOS = {
  jefatura: ['Jefatura', PERMISOS.map(p => p[0])],
  subjefatura: ['Subjefatura', ['verfed', 'agenda', 'equipo']],
  psicologo: ['Psicología', ['consulta', 'justif', 'federal', 'clinicos', 'verfed', 'agenda', 'firma', 'visto']],
  practicas: ['Prácticas', ['consulta', 'clinicos', 'agenda']],
  recepcion: ['Recepción', ['agenda']]
};
// La base de datos aplica estos mismos permisos por su cuenta (base.sql)
const permisosDe = r => r === 'jefatura' ? RANGOS.jefatura[1] : db.permisos[r] || RANGOS[r]?.[1] || [];
const yo = () => db.equipo.find(m => m.id === db.yo);
const puede = p => (!nube && !db.equipo.length) || permisosDe(yo()?.rango).includes(p);
const PERMISO_DE = { consulta: 'consulta', pareja: 'consulta', test: 'consulta', justificante: 'justif', psicotecnico: 'federal', reincorporacion: 'federal', examen: 'federal', banco: 'federal', agenda: 'agenda', solicitudes: 'agenda', ficha: 'rangos', rangos: 'rangos' };
const veDoc = d => TIPOS[d.tipo].federal ? puede('federal') || puede('verfed') : puede('clinicos');
const permitida = v => v === 'pacientes' ? puede('clinicos') || puede('federal') || puede('verfed') : !PERMISO_DE[v] || puede(PERMISO_DE[v]);

/* ---------- Formularios ---------- */
const SINTOMAS = ['Insomnio', 'Pesadillas', 'Ansiedad', 'Irritabilidad', 'Tristeza', 'Culpa', 'Aislamiento', 'Recuerdos intrusivos', 'Hipervigilancia', 'Falta de concentración'];
const persona = (extra = []) => ({ s: 'Paciente', c: [{ id: 'nombre', l: 'Nombre y apellidos', req: 1, list: 1 }, { id: 'nac', l: 'Fecha de nacimiento', t: 'date' }, ...extra] });
const escalas = ['Malestar general', 'Ansiedad', 'Problemas de sueño', 'Irritabilidad'].map((l, i) => ({ id: 'e' + i, l, t: 'range' }));
const TIPOS = {
  consulta: {
    n: 'Consulta', intro: 'Rellena la sesión y genera el informe. Se guarda en el expediente del paciente.', bt: 'Generar informe',
    f: [persona([{ id: 'ocup', l: 'Ocupación' }, { id: 'tel', l: 'Teléfono' }]),
      { s: 'Sesión', c: [{ id: 'tipo', l: 'Tipo de sesión', o: ['Primera consulta', 'Seguimiento', 'Intervención en crisis', 'Terapia de pareja', 'Terapia familiar', 'Duelo', 'Adicciones'] }, { id: 'fecha', l: 'Fecha y hora', t: 'datetime-local', h: 'Vacía: la del momento de generar' }, { id: 'motivo', l: 'Motivo de consulta', t: 'area', req: 1 }, { id: 'relato', l: 'Desarrollo de la sesión', t: 'area' }] },
      { s: 'Exploración', c: [{ id: 'sint', l: 'Síntomas', t: 'chips', o: SINTOMAS }, ...escalas, { id: 'riesgo', l: 'Riesgo valorado', o: ['Sin riesgo', 'Leve', 'Moderado', 'Alto'] }] },
      { s: 'Conclusión y plan', c: [{ id: 'juicio', l: 'Impresión clínica', t: 'area' }, { id: 'tec', l: 'Técnicas trabajadas', t: 'chips', o: ['Escucha activa', 'Respiración', 'Reestructuración cognitiva', 'Exposición gradual', 'EMDR', 'Resolución de problemas'] }, { id: 'plan', l: 'Pautas y tratamiento', t: 'area' }, { id: 'prox', l: 'Próxima cita', t: 'datetime-local', h: 'Se añade sola a la agenda' }] }],
    ej: { nombre: 'Marta Quiroga', nac: '1992-04-18', ocup: 'Mecánica', tel: '555-0142', tipo: 'Primera consulta', motivo: 'Acude tras sufrir un atraco en su taller hace dos semanas.', relato: 'Relata miedo a quedarse sola en el local y sobresaltos con los ruidos fuertes. Colabora y se expresa con claridad.', sint: ['Insomnio', 'Ansiedad', 'Hipervigilancia'], e0: 6, e1: 7, e2: 6, e3: 3, riesgo: 'Leve', juicio: 'Reacción de estrés agudo relacionada con el atraco.', tec: ['Escucha activa', 'Respiración'], plan: 'Ejercicios de respiración dos veces al día. Volver al taller acompañada durante la primera semana.' }
  },
  reincorporacion: {
    n: 'Vuelta al servicio', intro: 'Valora si el agente puede volver a la calle. La propuesta se calcula sola y tú tienes la última palabra.', bt: 'Generar dictamen', federal: 1,
    f: [{ ...persona([{ id: 'placa', l: 'ID o placa' }, { id: 'cuerpo', l: 'Cuerpo', o: ['FBI', 'LSPD', 'LSSD', 'EMS'] }]), s: 'Agente' },
      { s: 'Incidente', c: [{ id: 'inc', l: 'Tipo de incidente', o: ['Tiroteo', 'Muerte de un compañero', 'Herida en acto de servicio', 'Secuestro', 'Operación encubierta prolongada', 'Otro'] }, { id: 'finc', l: 'Fecha del incidente', t: 'date' }, { id: 'relato', l: 'Qué cuenta el agente', t: 'area', req: 1 }] },
      { s: 'Exploración', c: [{ id: 'sint', l: 'Síntomas', t: 'chips', o: SINTOMAS }, ...escalas] },
      { s: 'Dictamen', c: [{ id: 'dict', l: 'Dictamen', o: ['Según la propuesta', 'Apto para el servicio', 'Servicio limitado, sin arma', 'Baja temporal'] }, { id: 'rev', l: 'Próxima revisión', t: 'datetime-local', h: 'Se añade sola a la agenda' }, { id: 'plan', l: 'Recomendaciones', t: 'area' }] }],
    ej: { nombre: 'Daniel Ferrer', nac: '1988-11-02', placa: 'F-217', cuerpo: 'FBI', inc: 'Tiroteo', relato: 'Intervino en un tiroteo en el puerto. Usó su arma y un sospechoso resultó herido. Refiere sueño ligero y repasa la escena a menudo.', sint: ['Insomnio', 'Recuerdos intrusivos', 'Culpa'], e0: 4, e1: 5, e2: 6, e3: 3, dict: 'Según la propuesta', plan: 'Tareas de oficina durante una semana y dos sesiones de seguimiento.' }
  },
  justificante: {
    n: 'Justificantes y bajas', intro: 'Un documento corto para entregar a la empresa, a la facción o al hospital.', bt: 'Generar documento',
    f: [persona([{ id: 'dest', l: 'Dirigido a', ph: 'Empresa, facción u hospital' }]),
      { s: 'Documento', c: [{ id: 'tipo', l: 'Tipo', o: ['Justificante de asistencia', 'Baja psicológica', 'Alta terapéutica', 'Derivación médica'] }, { id: 'desde', l: 'Desde', t: 'date' }, { id: 'hasta', l: 'Hasta', t: 'date' }, { id: 'motivo', l: 'Texto', t: 'area', req: 1 }, { id: 'plan', l: 'Recomendaciones', t: 'area' }] }],
    ej: { nombre: 'Marta Quiroga', nac: '1992-04-18', dest: 'Taller Benny\'s', tipo: 'Baja psicológica', motivo: 'La paciente presenta una reacción de estrés agudo que desaconseja su actividad laboral durante el periodo indicado.', plan: 'Reposo y continuidad del tratamiento en consulta.' }
  },
  pareja: {
    n: 'Test de pareja', intro: 'Rellena los datos de los dos. Después cada miembro responde las 20 preguntas por separado, sin ver las respuestas del otro.', bt: 'Comenzar test',
    f: [{ s: 'Pareja', c: [{ id: 'nombre', l: 'Primer miembro', req: 1, list: 1 }, { id: 'nac', l: 'Fecha de nacimiento del primero', t: 'date' }, { id: 'nombre2', l: 'Segundo miembro', req: 1, list: 1 }, { id: 'nac2', l: 'Fecha de nacimiento del segundo', t: 'date' }, { id: 'junt', l: 'Tiempo juntos', ph: 'Por ejemplo, 3 años' }, { id: 'sit', l: 'Situación', o: ['Noviazgo', 'Convivencia', 'Matrimonio', 'Separación temporal'] }] },
      { s: 'Motivo', c: [{ id: 'motivo', l: 'Por qué acuden', t: 'area' }] }],
    ej: { nombre: 'Marta Quiroga', nac: '1992-04-18', nombre2: 'Rubén Salas', nac2: '1990-01-27', junt: '4 años', sit: 'Convivencia', motivo: 'Discuten a menudo desde el atraco al taller y sienten que se han distanciado.' }
  },
  psicotecnico: {
    n: 'Psicotécnico FBI', intro: 'Rellena los datos y la entrevista. Después lee las preguntas al agente y marca sus respuestas.', bt: 'Comenzar examen', federal: 1,
    f: [{ s: 'Agente', c: [{ id: 'nombre', l: 'Nombre y apellidos', req: 1, list: 1 }, { id: 'placa', l: 'ID o placa' }, { id: 'nac', l: 'Fecha de nacimiento', t: 'date' }, { id: 'rango', l: 'Rango o puesto', ph: 'Aspirante, agente especial…' }, { id: 'proc', l: 'Motivo de la evaluación', o: ['Ingreso en el FBI', 'Renovación periódica', 'Ascenso', 'Unidad especial', 'Operaciones encubiertas'] }] },
      { s: 'Entrevista previa', c: [{ id: 'act', l: 'Actitud', o: ['Colaboradora', 'Reservada', 'Defensiva', 'Hostil'] }, { id: 'disc', l: 'Discurso', o: ['Claro y coherente', 'Impreciso', 'Incoherente'] }, { id: 'sust', l: 'Test de sustancias', o: ['Negativo', 'No realizado', 'Positivo'], h: 'Un positivo da no apto' }, { id: 'ries', l: 'Riesgo para sí o para otros', o: ['No se aprecia', 'Se aprecia'], h: 'Si se aprecia, da no apto' }, { id: 'notas', l: 'Notas de la entrevista', t: 'area' }] },
      { s: 'Examen', c: [{ id: 'num', l: 'Número de preguntas', o: ['10', '20', '30', '40'], d: '20' }, { id: 'val', l: 'Validez del certificado', o: ['3 meses', '6 meses', '12 meses'], d: '6 meses' }] }],
    ej: { nombre: 'Daniel Ferrer', placa: 'F-217', nac: '1988-11-02', rango: 'Agente especial', proc: 'Renovación periódica', act: 'Colaboradora', disc: 'Claro y coherente', sust: 'Negativo', ries: 'No se aprecia', notas: 'Se muestra tranquilo y responde sin evasivas.', num: '10', val: '6 meses' }
  }
};
const campo = (c, v) => {
  const id = 'c-' + c.id, val = v[c.id] ?? c.d ?? '', h = c.h ? `<span class="hint">${c.h}</span>` : '';
  if (c.t === 'chips') return `<div class="f x" role="group" aria-label="${c.l}"><span class="lab">${c.l}</span><div class="chips">${c.o.map((o, i) => `<label><input type="checkbox" id="${id}-${i}" data-k="${c.id}" value="${o}" ${(val || []).includes(o) ? 'checked' : ''}><span>${o}</span></label>`).join('')}</div></div>`;
  if (c.t === 'range') return `<div class="f"><label for="${id}">${c.l}: <output id="o-${c.id}">${val || 0}</output>/10</label><input type="range" min="0" max="10" id="${id}" data-k="${c.id}" value="${val || 0}"></div>`;
  const i = c.o ? `<select id="${id}" data-k="${c.id}">${c.o.map(o => `<option ${o === val ? 'selected' : ''}>${o}</option>`).join('')}</select>`
    : c.t === 'area' ? `<textarea id="${id}" data-k="${c.id}" ${c.req ? 'required' : ''}>${esc(val)}</textarea>`
      : `<input id="${id}" data-k="${c.id}" type="${c.t || 'text'}" value="${esc(val)}" placeholder="${c.ph || ''}" ${c.req ? 'required' : ''} ${c.list ? 'list="lp" autocomplete="off"' : ''}>`;
  return `<div class="f ${c.t === 'area' ? 'x' : ''}"><label for="${id}">${c.l}${c.req ? ' *' : ''}</label>${i}${h}</div>`;
};
const leer = form => { const d = {}; for (const e of $$('[data-k]', form)) { const k = e.dataset.k; if (e.type === 'checkbox') { d[k] ??= []; if (e.checked) d[k].push(e.value); } else d[k] = e.type === 'range' ? +e.value : e.value.trim(); } return d; };
function propuesta(d) {
  const t = escalas.reduce((a, e) => a + (+d[e.id] || 0), 0) + (d.sint || []).length;
  return t >= 26 ? 'Baja temporal' : t >= 13 ? 'Servicio limitado, sin arma' : 'Apto para el servicio';
}

function verFormulario(k) {
  const T = TIPOS[k], v = db.borradores[k] || {}, ed = db.editando[k];
  app.innerHTML = `<main class="w p"><div class="head"><div><h1>${T.n}</h1><p>${T.intro}</p></div><div class="row"><button class="s" type="button" id="ej">Cargar ejemplo</button><button class="t" type="button" id="limpia">Vaciar</button></div></div>
  ${ed ? '<p class="box">Estás corrigiendo un documento ya guardado. Al generarlo se sustituye.</p>' : ''}
  <form novalidate>${T.f.map(s => `<fieldset><legend>${s.s}</legend>${s.c.map(c => campo(c, v)).join('')}</fieldset>`).join('')}
  ${k === 'reincorporacion' ? '<p class="box" id="prop"></p><br>' : ''}<datalist id="lp">${pacientes().map(p => `<option value="${esc(p.nombre)}">`).join('')}</datalist>
  <p class="err" id="err" role="alert"></p><div class="row"><button>${T.bt}</button></div></form></main>`;
  const form = $('form'), prop = () => { const p = $('#prop'); if (p) p.innerHTML = `Propuesta según los síntomas y las escalas: <b>${propuesta(leer(form))}</b>`; };
  prop();
  form.oninput = e => { if (e.target.type === 'range') $('#o-' + e.target.dataset.k).textContent = e.target.value; db.borradores[k] = leer(form); guardar(); prop(); };
  $('#c-nombre').onchange = e => { // completa los datos que ya constan del paciente
    const p = pacientes().find(p => norm(p.nombre) === norm(e.target.value)); if (!p) return;
    for (const c of ['nac', 'placa', 'tel', 'ocup', 'rango']) { const i = $('#c-' + c); if (i && !i.value) for (const d of p.docs) if (dato(d, p.nombre, c)) { i.value = dato(d, p.nombre, c); break; } }
    db.borradores[k] = leer(form); guardar();
  };
  $('#ej').onclick = () => { const antes = db.borradores[k]; db.borradores[k] = structuredClone(T.ej); guardar(); pintar(); aviso('Ejemplo cargado.', () => { db.borradores[k] = antes; }); };
  $('#limpia').onclick = () => { const a = db.borradores[k], b = ed; delete db.borradores[k]; delete db.editando[k]; guardar(); pintar(); aviso('Formulario vacío.', () => { db.borradores[k] = a; if (b) db.editando[k] = b; }); };
  form.onsubmit = e => {
    e.preventDefault();
    const mal = $$('[required]', form).filter(i => !i.value.trim());
    if (mal.length) { $('#err').textContent = 'Falta por rellenar: ' + mal.map(i => $(`label[for="${i.id}"]`).textContent.replace(' *', '')).join(', ') + '.'; mal[0].focus(); return; }
    const d = leer(form);
    if (d.desde && d.hasta && d.hasta < d.desde) { $('#err').textContent = 'La fecha final es anterior a la inicial.'; return; }
    if (k === 'pareja' && norm(d.nombre) === norm(d.nombre2)) { $('#err').textContent = 'Los dos miembros tienen el mismo nombre.'; return; }
    if (k === 'pareja') return empezarTest(d);
    if (k === 'psicotecnico') return empezarExamen(d);
    if ('fecha' in d && !d.fecha) d.fecha = local();
    if (k === 'reincorporacion') d.final = d.dict === 'Según la propuesta' ? propuesta(d) : d.dict;
    const doc = guardarDoc(k, d), c = d.prox || d.rev;
    db.citas = db.citas.filter(x => x.doc !== doc.id || x.hecha);
    if (c) db.citas.push({ id: uid(), nombre: d.nombre, tipo: k === 'consulta' ? 'Consulta' : 'Vuelta al servicio', cuando: c, nota: '', prof: doc.ficha.nombre, doc: doc.id });
    guardar(); ir('doc-' + doc.id);
  };
}
function guardarDoc(k, d) {
  const viejo = db.docs.find(x => x.id === db.editando[k]);
  const doc = viejo || { id: uid(), tipo: k, creado: local(), ref: `${new Date().getFullYear()}-${String(nube ? nube.toma() : ++db.n).padStart(4, '0')}` };
  doc.d = d; doc.ficha = { ...db.ficha }; doc.revisar = !puede('firma'); delete doc.visto; // sin permiso de firma, espera el visto bueno
  if (!viejo) db.docs.unshift(doc);
  delete db.borradores[k]; delete db.editando[k]; guardar(); return doc;
}

/* ---------- Examen psicotécnico ---------- */
const baraja = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function empezarExamen(d) {
  const n = +d.num, grupos = baraja(Object.keys(COMPETENCIAS)).map(c => baraja(PREGUNTAS.map((q, i) => i).filter(i => PREGUNTAS[i][0] === c))), sel = [];
  while (sel.length < n) for (const g of grupos) if (sel.length < n && g.length) sel.push(g.pop()); // reparto igualado por competencia
  // Se guarda el texto de cada pregunta: así cambiar el banco no altera exámenes ya hechos
  db.examen = { d, q: baraja(sel).map(i => ({ c: PREGUNTAS[i][0], t: PREGUNTAS[i][1], o: baraja([0, 1, 2, 3]).map(j => ({ t: PREGUNTAS[i][2 + j], p: 3 - j })), r: null })), i: 0, fin: false };
  guardar(); ir('examen');
}
function calcular(ex) {
  const g = {}; for (const q of ex.q) { const z = g[q.c] ??= [0, 0]; z[0] += q.o[q.r].p; z[1] += 3; }
  const comp = Object.entries(COMPETENCIAS).filter(([c]) => g[c]).map(([c, n]) => [n, Math.round(g[c][0] / g[c][1] * 100)]);
  const pct = Math.round(ex.q.reduce((a, q) => a + q.o[q.r].p, 0) / (ex.q.length * 3) * 100), ceros = ex.q.filter(q => !q.o[q.r].p).length, bajas = comp.filter(c => c[1] < 50).map(c => c[0]);
  const { d } = ex, motivos = [];
  if (d.sust === 'Positivo') motivos.push('test de sustancias positivo');
  if (d.ries === 'Se aprecia') motivos.push('riesgo apreciado en la entrevista');
  if (pct < 60) motivos.push('puntuación inferior al 60 %');
  if (ceros > ex.q.length * .15) motivos.push('demasiadas respuestas incompatibles con el servicio');
  const dudas = [];
  if (pct < 75) dudas.push('puntuación inferior al 75 %'); if (bajas.length) dudas.push('puntuación baja en ' + bajas.join(', ').toLowerCase());
  if (ceros) dudas.push(ceros === 1 ? 'una respuesta incompatible' : ceros + ' respuestas incompatibles'); if (d.act === 'Hostil') dudas.push('actitud hostil'); if (d.disc === 'Incoherente') dudas.push('discurso incoherente');
  const dict = motivos.length ? 'No apto' : dudas.length ? 'Apto con reservas' : 'Apto';
  const obs = dict === 'Apto' ? 'El agente muestra estabilidad emocional, buen criterio y conducta ajustada a las exigencias del servicio federal.'
    : dict === 'Apto con reservas' ? `Puede ejercer con seguimiento psicológico. Motivos: ${dudas.join('; ')}.` : `No se recomienda su servicio activo. Motivos: ${motivos.join('; ')}. Puede solicitar una nueva evaluación.`;
  return { comp, pct, ceros, dict, obs };
}
function verExamen() {
  const ex = db.examen;
  if (!ex) return ir('psicotecnico');
  if (ex.fin) return verResultado();
  const q = ex.q[ex.i], n = ex.q.length;
  app.innerHTML = `<main class="w p"><div class="q"><div class="row" style="justify-content:space-between"><b>${esc(ex.d.nombre)}</b><span>Pregunta ${ex.i + 1} de ${n}</span></div><div class="prog"><i style="width:${(ex.i + 1) / n * 100}%"></i></div>
  <h2 tabindex="-1">${esc(q.t)}</h2><div class="op">${q.o.map((o, i) => `<button type="button" aria-pressed="${q.r === i}" data-i="${i}"><b>${'ABCD'[i]}</b><span>${esc(o.t)}</span></button>`).join('')}</div>
  <div class="row"><button class="s" id="ant" ${ex.i ? '' : 'disabled'}>Anterior</button><button id="sig" ${q.r === null ? 'disabled' : ''}>${ex.i === n - 1 ? 'Ver resultado' : 'Siguiente'}</button><button class="t" id="can">Cancelar examen</button></div><p class="hint">Teclas A a D o 1 a 4 para elegir, Intro para avanzar.</p></div></main>`;
  $$('.op button').forEach(b => b.onclick = () => elegir(+b.dataset.i));
  $('#ant').onclick = () => { ex.i--; guardar(); verExamen(); };
  $('#sig').onclick = avanzar;
  $('#can').onclick = () => { db.examen = null; guardar(); ir('psicotecnico'); aviso('Examen cancelado.', () => { db.examen = ex; location.hash = 'examen'; }); };
}
function elegir(i) { const ex = db.examen; ex.q[ex.i].r = i; guardar(); $$('.op button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('#sig').disabled = false; }
function avanzar() { const ex = db.examen; if (ex.q[ex.i].r === null) return; if (ex.i < ex.q.length - 1) ex.i++; else ex.fin = true; guardar(); verExamen(); scrollTo(0, 0); $('h2')?.focus({ preventScroll: true }); }
addEventListener('keydown', e => {
  if (vista() !== 'examen' || !db.examen || db.examen.fin || e.ctrlKey || e.metaKey || e.altKey) return;
  const i = 'abcd'.indexOf(e.key.toLowerCase()), j = '1234'.indexOf(e.key);
  if (i >= 0 || j >= 0) elegir(Math.max(i, j)); else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); avanzar(); }
  else if (e.key === 'Enter' && document.activeElement.closest('.op')) { e.preventDefault(); if (document.activeElement.getAttribute('aria-pressed') === 'true') avanzar(); else elegir(+document.activeElement.dataset.i); }
});
const barras = c => c.map(([n, p]) => `<div class="bar ${p < 50 ? 'low' : ''}"><span>${n}</span><div class="prog"><i style="width:${p}%"></i></div><span>${p} %</span></div>`).join('');
const respuestas = ex => ex.q.map(q => `<details><summary>${esc(q.t)} (${q.o[q.r].p}/3)</summary><ul class="pts">${[...q.o].sort((a, b) => b.p - a.p).map(o => `<li><b>${o.p}</b><span>${esc(o.t)}${o === q.o[q.r] ? ' <strong>(elegida)</strong>' : ''}</span></li>`).join('')}</ul></details>`).join('');
function verResultado() {
  const ex = db.examen, R = calcular(ex);
  app.innerHTML = `<main class="w p"><h1>Resultado de ${esc(ex.d.nombre)}</h1><div class="res"><div class="big ${R.dict === 'No apto' ? 'bad' : ''}"><strong>${R.pct} %</strong><h2>${R.dict}</h2><p>${ex.q.length} preguntas, ${R.ceros} ${R.ceros === 1 ? 'incompatible' : 'incompatibles'}</p></div><div>${barras(R.comp)}</div></div>
  <form><fieldset><legend>Certificado</legend><div class="f"><label for="r-dict">Dictamen final</label><select id="r-dict">${['Apto', 'Apto con reservas', 'No apto'].map(o => `<option ${o === (ex.dict || R.dict) ? 'selected' : ''}>${o}</option>`).join('')}</select><span class="hint">Propuesto: ${R.dict}. Puedes cambiarlo.</span></div>
  <div class="f x"><label for="r-obs">Observaciones</label><textarea id="r-obs">${esc(ex.obs ?? R.obs)}</textarea></div></fieldset>
  <div class="row"><button>Generar certificado</button><button type="button" class="s" id="rep">Repetir examen</button></div></form>
  <section><h2>Respuestas</h2><br>${respuestas(ex)}</section></main>`;
  $('form').oninput = () => { ex.dict = $('#r-dict').value; ex.obs = $('#r-obs').value; guardar(); };
  $('#rep').onclick = () => { empezarExamen(ex.d); pintar(); aviso('Examen nuevo.', () => { db.examen = ex; }); };
  $('form').onsubmit = e => {
    e.preventDefault(); ex.dict = $('#r-dict').value; ex.obs = $('#r-obs').value;
    const doc = guardarDoc('psicotecnico', { ...ex.d, final: ex.dict, obs: ex.obs, pct: R.pct, comp: R.comp, ex: { ...ex } });
    db.examen = null; guardar(); ir('doc-' + doc.id);
  };
}

/* ---------- Test de pareja ---------- */
const NP = PREGUNTAS_PAREJA.length;
function empezarTest(d) {
  // r = [respuestas del primero, respuestas del segundo]; i recorre las 20 preguntas de uno y luego las del otro
  db.testp = { d, q: PREGUNTAS_PAREJA.map(p => ({ a: p[0], t: p[1], s: p[6] || 0, o: baraja([0, 1, 2, 3]).map(j => ({ t: p[2 + j], p: 3 - j })) })), r: [Array(NP).fill(null), Array(NP).fill(null)], i: 0, paso: 0, fin: false };
  guardar(); ir('test');
}
const NIVELES = [[75, 'Relación sólida', 'La pareja tiene una base firme. Bastan una o dos sesiones para reforzar lo que ya funciona.'], [50, 'Relación con áreas por trabajar', 'Hay una buena base y puntos concretos que mejorar. Se recomienda terapia de pareja quincenal.'], [25, 'Relación en crisis', 'El malestar afecta a varias áreas. Se recomienda terapia de pareja semanal.'], [0, 'Relación muy deteriorada', 'Antes de la terapia conjunta, se recomiendan sesiones individuales para aclarar qué quiere cada uno.']];
function calcularTest(t) {
  const pts = (n, a) => { const l = t.q.map((q, i) => [q, t.r[n][i]]).filter(x => !a || x[0].a === a); return l.reduce((s, [q, r]) => s + q.o[r].p, 0); };
  const total = [pts(0), pts(1)], max = t.q.length * 3, pct = Math.round((total[0] + total[1]) / (max * 2) * 100);
  const areas = Object.entries(AREAS_PAREJA).map(([a, [n, consejo]]) => { const m = t.q.filter(q => q.a === a).length * 3, x = [0, 1].map(k => Math.round(pts(k, a) / m * 100)); return { n, consejo, x, media: Math.round((pts(0, a) + pts(1, a)) / (m * 2) * 100) }; });
  const nivel = NIVELES.find(n => pct >= n[0]), flojas = [...areas].sort((a, b) => a.media - b.media).filter(a => a.media < 75).slice(0, 2), lejos = areas.filter(a => Math.abs(a.x[0] - a.x[1]) >= 30);
  const alertas = t.q.flatMap((q, i) => q.s ? [0, 1].filter(k => q.o[t.r[k][i]].p === 0).map(k => [k, q.t, q.o[t.r[k][i]].t]) : []);
  const dif = lejos.length ? `Ven de forma distinta: ${lejos.map(a => a.n.toLowerCase()).join(', ')}. Conviene hablarlo en sesión.` : 'Los dos tienen una visión parecida de la relación.';
  return { total, max, pct, areas, final: nivel[1], dif, alertas, obs: [nivel[2], ...flojas.map(a => `${a.n}: ${a.consejo}`)].join('\n') };
}
const avisoSeguridad = (al, d) => al.length ? `<div class="box alerta"><h2>Aviso privado de seguridad</h2><p>No sale en el informe. Habla a solas con la persona antes de seguir y no lo comentes delante de su pareja.</p><ul class="pts">${al.map(([k, p, r]) => `<li><span><strong>${esc(k ? d.nombre2 : d.nombre)}.</strong> ${esc(p)} ${esc(r)}.</span></li>`).join('')}</ul></div>` : '';
const respuestasTest = t => t.q.map((q, i) => { const x = [0, 1].map(k => q.o[t.r[k][i]]); return `<details><summary>${esc(q.t)} (${x[0].p} y ${x[1].p})</summary><ul class="pts">${[t.d.nombre, t.d.nombre2].map((n, k) => `<li><b>${x[k].p}</b><span><strong>${esc(n)}:</strong> ${esc(x[k].t)}</span></li>`).join('')}</ul></details>`; }).join('');
function verTest() {
  const t = db.testp; if (!t) return ir('pareja');
  if (t.fin) return verResultadoTest();
  const k = t.i < NP ? 0 : 1, n = t.i % NP, quien = k ? t.d.nombre2 : t.d.nombre, otro = k ? t.d.nombre : t.d.nombre2;
  if (t.paso === k) { // pantalla de turno, para que nadie vea las respuestas del otro
    app.innerHTML = `<main class="w p"><div class="q"><h1>Responde ${esc(quien)}</h1><p>${esc(otro)} no debería estar delante. Son ${NP} preguntas con cuatro respuestas. Lee cada una en voz alta y marca la que elija.</p><div class="row"><button id="ya">Empezar con ${esc(quien)}</button><button class="t" id="can">Cancelar test</button></div></div></main>`;
    $('#ya').onclick = () => { t.paso = k + 1; guardar(); verTest(); };
  } else {
    const q = t.q[n], r = t.r[k][n];
    app.innerHTML = `<main class="w p"><div class="q"><div class="row" style="justify-content:space-between"><b>${esc(quien)}</b><span>Pregunta ${n + 1} de ${NP}</span></div><div class="prog"><i style="width:${(n + 1) / NP * 100}%"></i></div>
    <h2 tabindex="-1">${esc(q.t)}</h2><div class="op">${q.o.map((o, i) => `<button type="button" aria-pressed="${r === i}" data-i="${i}"><b>${'ABCD'[i]}</b><span>${esc(o.t)}</span></button>`).join('')}</div>
    <div class="row"><button class="s" id="ant" ${n ? '' : 'disabled'}>Anterior</button><button id="sig" ${r === null ? 'disabled' : ''}>${n < NP - 1 ? 'Siguiente' : k ? 'Ver resultado' : 'Terminar su parte'}</button><button class="t" id="can">Cancelar test</button></div><p class="hint">Teclas A a D o 1 a 4 para elegir, Intro para avanzar.</p></div></main>`;
    $$('.op button').forEach(b => b.onclick = () => elegirTest(+b.dataset.i));
    $('#ant').onclick = () => { t.i--; guardar(); verTest(); };
    $('#sig').onclick = avanzarTest;
  }
  $('#can').onclick = () => { db.testp = null; delete db.editando.pareja; guardar(); ir('pareja'); aviso('Test cancelado.', () => { db.testp = t; location.hash = 'test'; }); };
}
function elegirTest(i) { const t = db.testp; t.r[t.i < NP ? 0 : 1][t.i % NP] = i; guardar(); $$('.op button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('#sig').disabled = false; }
function avanzarTest() { const t = db.testp; if (t.r[t.i < NP ? 0 : 1][t.i % NP] === null) return; if (t.i < NP * 2 - 1) t.i++; else t.fin = true; guardar(); verTest(); scrollTo(0, 0); $('h2')?.focus({ preventScroll: true }); }
addEventListener('keydown', e => {
  const t = db.testp; if (vista() !== 'test' || !t || t.fin || !$('.op') || !puede('consulta') || e.ctrlKey || e.metaKey || e.altKey) return;
  const i = Math.max('abcd'.indexOf(e.key.toLowerCase()), '1234'.indexOf(e.key)), f = document.activeElement;
  if (i >= 0) elegirTest(i);
  else if (e.key === 'Enter' && f?.closest('.op')) { e.preventDefault(); if (f.getAttribute('aria-pressed') === 'true') avanzarTest(); else elegirTest(+f.dataset.i); }
  else if (e.key === 'Enter' && f?.tagName !== 'BUTTON' && f?.tagName !== 'A') { e.preventDefault(); avanzarTest(); }
});
function verResultadoTest() {
  const t = db.testp, R = calcularTest(t), nn = [t.d.nombre, t.d.nombre2];
  app.innerHTML = `<main class="w p"><h1>Resultado de ${esc(nn.join(' y '))}</h1>${avisoSeguridad(R.alertas, t.d)}<div class="res"><div class="big ${R.pct < 50 ? 'bad' : ''}"><strong>${R.pct} %</strong><h2>${R.final}</h2>${nn.map((n, k) => `<p>${esc(n)}: ${R.total[k]} de ${R.max} puntos</p>`).join('')}</div>
  <div><div class="par"><span></span>${nn.map(n => `<b>${esc(n.split(' ')[0])}</b>`).join('')}</div>${R.areas.map(a => `<div class="par"><span>${a.n}</span>${a.x.map(v => `<div class="${v < 50 ? 'low' : ''}"><div class="prog"><i style="width:${v}%"></i></div><span>${v} %</span></div>`).join('')}</div>`).join('')}<p class="muted" style="margin-top:12px">${R.dif}</p></div></div>
  <form><fieldset><legend>Informe</legend><div class="f"><label for="r-dict">Valoración</label><select id="r-dict">${NIVELES.map(n => `<option ${n[1] === (t.dict || R.final) ? 'selected' : ''}>${n[1]}</option>`).join('')}</select><span class="hint">Propuesta por puntuación: ${R.final}. Puedes cambiarla.</span></div>
  <div class="f x"><label for="r-obs">Recomendaciones</label><textarea id="r-obs">${esc(t.obs ?? R.obs)}</textarea></div></fieldset><div class="row"><button>Generar informe</button><button type="button" class="s" id="rep">Repetir test</button></div></form>
  <section><h2>Respuestas</h2><br>${respuestasTest(t)}</section></main>`;
  $('form').oninput = () => { t.dict = $('#r-dict').value; t.obs = $('#r-obs').value; guardar(); };
  $('#rep').onclick = () => { empezarTest(t.d); aviso('Test nuevo.', () => { db.testp = t; }); };
  $('form').onsubmit = e => {
    e.preventDefault(); t.dict = $('#r-dict').value; t.obs = $('#r-obs').value;
    const doc = guardarDoc('pareja', { ...t.d, final: t.dict, obs: t.obs, pct: R.pct, tp: { ...t } });
    db.testp = null; guardar(); ir('doc-' + doc.id);
  };
}

/* ---------- Documento ---------- */
function sumaMeses(s, m) { const d = aFecha(s), dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + m); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return local(d); }
function modelo(r) {
  const d = r.d, T = TIPOS[r.tipo], f = r.ficha, filas = [], bl = [], add = (l, v) => v && filas.push([l, v]), B = (h, p) => p && bl.push({ h, p });
  add(T.federal ? 'Agente' : r.tipo === 'pareja' ? 'Primer miembro' : 'Paciente', d.nombre); add('Fecha de nacimiento', fFecha(d.nac));
  if (r.tipo === 'pareja') { add('Segundo miembro', d.nombre2); add('Fecha de nacimiento', fFecha(d.nac2)); }
  if (r.revisar) add('Estado', 'Pendiente de visto bueno'); if (r.visto) add('Visto bueno', r.visto);
  let titulo = '', v = null; const esc4 = () => { const b = escalas.filter(e => +d[e.id]).map(e => [e.l, d[e.id] * 10]); if (b.length) bl.push({ h: 'Escalas de 0 a 10', barras: b, inverso: 1 }); };
  if (r.tipo === 'consulta') {
    titulo = 'Informe psicológico'; add('Tipo de sesión', d.tipo); add('Fecha de la sesión', fHora(d.fecha)); add('Ocupación', d.ocup); add('Teléfono', d.tel); add('Riesgo valorado', d.riesgo); add('Próxima cita', fHora(d.prox));
    B('Motivo de consulta', d.motivo); B('Desarrollo de la sesión', d.relato); B('Síntomas', (d.sint || []).join(', ')); esc4(); B('Impresión clínica', d.juicio); B('Técnicas trabajadas', (d.tec || []).join(', ')); B('Pautas y tratamiento', d.plan);
  } else if (r.tipo === 'reincorporacion') {
    titulo = 'Dictamen de vuelta al servicio'; add('ID o placa', d.placa); add('Cuerpo', d.cuerpo); add('Incidente', d.inc); add('Fecha del incidente', fFecha(d.finc)); add('Próxima revisión', fHora(d.rev));
    v = { texto: d.final, tono: d.final === 'Baja temporal' ? 'mal' : '' }; B('Relato del agente', d.relato); B('Síntomas', (d.sint || []).join(', ')); esc4(); B('Recomendaciones', d.plan);
  } else if (r.tipo === 'justificante') {
    titulo = d.tipo; add('Dirigido a', d.dest); add('Desde', fFecha(d.desde)); add('Hasta', fFecha(d.hasta)); B('Se hace constar', d.motivo); B('Recomendaciones', d.plan);
  } else if (r.tipo === 'pareja') {
    const R = calcularTest(d.tp), corto = n => n.length > 24 ? n.slice(0, 23) + '…' : n;
    titulo = 'Informe de terapia de pareja'; add('Tiempo juntos', d.junt); add('Situación', d.sit); add('Test', `${d.tp.q.length} preguntas por persona`); add('Puntuación conjunta', `${R.total[0] + R.total[1]} de ${R.max * 2} puntos (${R.pct} %)`);
    v = { texto: d.final, tono: NIVELES.findIndex(n => n[1] === d.final) > 1 ? 'mal' : '' };
    B('Motivo de consulta', d.motivo); bl.push({ h: 'Resultado por áreas', barras: R.areas.map(a => [a.n, a.media]) }, { h: 'Puntuación de cada miembro', barras: [d.nombre, d.nombre2].map((n, k) => [corto(n), Math.round(R.total[k] / R.max * 100)]) });
    B('Visión de la relación', R.dif); B('Recomendaciones', d.obs);
  } else {
    titulo = 'Certificado psicotécnico'; add('ID o placa', d.placa); add('Rango o puesto', d.rango); add('Motivo', d.proc); add('Test de sustancias', d.sust); add('Puntuación', `${d.pct} % en ${d.ex.q.length} preguntas`);
    if (d.final !== 'No apto') add('Válido hasta', fFecha(sumaMeses(r.creado, parseInt(d.val))));
    v = { texto: d.final, tono: d.final === 'No apto' ? 'mal' : '' }; bl.push({ h: 'Resultado por competencias', barras: d.comp }); B('Entrevista', `Actitud ${d.act.toLowerCase()}. Discurso ${d.disc.toLowerCase()}.` + (d.notas ? ' ' + d.notas : '')); B('Observaciones', d.obs);
  }
  return { clinica: f.clinica || 'Gabinete psicológico', titulo, ref: r.ref, fecha: fFecha(r.creado), filas, veredicto: v, bloques: bl, federal: T.federal, firma: { firma: f.firma || f.nombre || '', nombre: f.nombre || 'Profesional responsable', cargo: f.cargo, colegiado: f.colegiado } };
}
const aTexto = m => [m.clinica, `${m.titulo} (ref. ${m.ref}, ${m.fecha})`, '', ...m.filas.map(f => f.join(': ')), ...(m.veredicto ? ['', 'Dictamen: ' + m.veredicto.texto] : []), ...m.bloques.flatMap(b => ['', b.h, ...(b.barras ? b.barras.map(([n, v]) => `- ${n}: ${b.inverso ? v / 10 + '/10' : v + ' %'}`) : [b.p])]), '', [m.firma.nombre, m.firma.cargo].filter(Boolean).join(', '), 'Documento de ficción para roleplay.'].join('\n');
let descargas = null;
if (window.claude?.use) claude.use('downloads').then(d => { descargas = d; }).catch(() => {});
async function bajar(nombre, blob) {
  try {
    if (descargas) { await descargas.save({ filename: nombre, data: blob }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch { aviso('No se ha descargado el archivo.'); }
}
const copiar = async (t, m) => { try { await navigator.clipboard.writeText(t); aviso(m || 'Copiado.'); } catch { aviso('El navegador no ha dejado copiar.'); } };
function verDoc(id) {
  const r = db.docs.find(x => x.id === id);
  if (!r) { app.innerHTML = '<main class="w p"><h1>Documento no encontrado</h1><p>Se ha borrado o se generó en otro navegador.</p><div><a class="b" href="#pacientes">Ver pacientes</a></div></main>'; return; }
  if (!veDoc(r)) return sinPermiso();
  const m = modelo(r), bloqueo = r.revisar ? 'disabled' : '', edita = puede(PERMISO_DE[r.tipo]), nom = norm(`${m.titulo} ${deQuien(r)}`).replace(/[^a-z0-9]+/g, '-');
  app.innerHTML = `<main class="w p"><div class="head"><div><h1>${esc(m.titulo)}</h1><p>${esc(deQuien(r))}, ref. ${r.ref}. Guardado en su expediente.</p></div></div>
  ${r.ficha.nombre ? '' : '<p class="box">Falta tu nombre en la firma. <span><a href="#equipo">Añádete al equipo</a> y vuelve a este documento: se firmará solo.</span></p>'}
  ${r.revisar ? `<div class="box"><b>Pendiente de visto bueno</b><p>Lo ha hecho ${esc(r.ficha.nombre)}. No se puede descargar hasta que alguien con permiso lo revise.</p>${puede('visto') ? '<div><button id="vb">Dar el visto bueno</button></div>' : ''}</div>` : ''}
  <div class="docw"><canvas role="img" aria-label="${esc(m.titulo)} de ${esc(deQuien(r))}"></canvas><aside><button id="png" ${bloqueo}>Descargar PNG</button><button class="s" id="pdf" ${bloqueo}>Descargar PDF</button><button class="s" id="txt" ${bloqueo}>Copiar texto</button>${edita ? '<button class="s" id="edi">Corregir datos</button>' : ''}${puede('borrar') ? '<button class="t" id="bor">Borrar documento</button>' : ''}</aside></div>${r.tipo === 'psicotecnico' && puede('federal') ? `<section><h2>Respuestas del examen</h2><p class="muted">Solo para el gabinete. No salen en el certificado.</p><br>${respuestas(r.d.ex)}</section>` : ''}${r.tipo === 'pareja' ? `${avisoSeguridad(calcularTest(r.d.tp).alertas, r.d)}<section><h2>Respuestas del test</h2><p class="muted">Solo para el gabinete. No salen en el informe.</p><br>${respuestasTest(r.d.tp)}</section>` : ''}</main>`;
  const cv = $('canvas'); dibujarDocumento(cv, m);
  $('#png').onclick = () => cv.toBlob(b => bajar(nom + '.png', b));
  $('#pdf').onclick = () => bajar(nom + '.pdf', canvasAPdf(cv));
  $('#txt').onclick = () => copiar(aTexto(m), 'Texto copiado.');
  if ($('#vb')) $('#vb').onclick = () => { r.revisar = false; r.visto = db.ficha.nombre; guardar(); pintar(); aviso('Visto bueno dado.'); };
  if (edita) $('#edi').onclick = () => { db.editando[r.tipo] = r.id; if (r.tipo === 'psicotecnico') { db.examen = structuredClone(r.d.ex); guardar(); ir('examen'); } else if (r.tipo === 'pareja') { db.testp = structuredClone(r.d.tp); guardar(); ir('test'); } else { db.borradores[r.tipo] = structuredClone(r.d); guardar(); ir(r.tipo); } };
  if ($('#bor')) $('#bor').onclick = () => { const i = db.docs.indexOf(r); db.docs.splice(i, 1); guardar(); ir('pacientes'); aviso('Documento borrado.', () => db.docs.splice(i, 0, r)); };
}

/* ---------- Pacientes, agenda, ficha, banco ---------- */
const nombres = d => [d.d.nombre, d.d.nombre2].filter(Boolean), deQuien = d => nombres(d).join(' y ');
// Dato personal de un paciente en un documento, sin mezclar los de los dos miembros de una pareja
const dato = (d, nombre, c) => d.tipo === 'pareja' && norm(d.d.nombre) !== norm(nombre) ? (c === 'nac' ? d.d.nac2 : '') : d.d[c];
function pacientes() { const m = new Map(); for (const d of db.docs.filter(veDoc)) for (const n of nombres(d)) { const k = norm(n); if (!m.has(k)) m.set(k, { nombre: n, docs: [] }); m.get(k).docs.push(d); } return [...m.values()]; }
const tituloDoc = r => r.tipo === 'justificante' ? r.d.tipo : r.tipo === 'consulta' ? 'Informe: ' + r.d.tipo.toLowerCase() : TIPOS[r.tipo].n + ': ' + r.d.final.toLowerCase();
const filaDoc = (r, nombre) => `<li><div><b>${esc(nombre ? deQuien(r) : tituloDoc(r))}</b><span class="muted">${nombre ? esc(tituloDoc(r)) + ', ' : ''}${fFecha(r.creado)}${r.revisar ? '. <strong>Pendiente de visto bueno</strong>' : ''}</span></div><a class="b s" href="#doc-${r.id}">Abrir</a></li>`;
function verPacientes() {
  const ps = pacientes();
  app.innerHTML = `<main class="w p"><div class="head"><div><h1>Pacientes</h1><p>Cada documento que generas se archiva aquí por nombre.</p></div>${puede('consulta') ? '<a class="b" href="#consulta">Nueva consulta</a>' : ''}</div>
  ${ps.length ? '<div class="f"><label for="bus">Buscar por nombre, placa o texto</label><input id="bus" type="search"></div>' : '<p class="box">Todavía no hay pacientes. Genera una consulta o un psicotécnico y su expediente aparecerá aquí.</p>'}<div id="lista"></div></main>`;
  const pinta = q => { const l = ps.filter(p => !q || norm(p.nombre + ' ' + p.docs.map(d => { const { ex, tp, ...x } = d.d; return JSON.stringify(x); }).join(' ')).includes(norm(q)));
    $('#lista').innerHTML = l.map((p, i) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(p.nombre)} <span class="muted">(${p.docs.length} ${p.docs.length === 1 ? 'documento' : 'documentos'})</span></summary><ul class="l" style="margin-top:12px">${p.docs.map(d => filaDoc(d)).join('')}</ul><div class="row">${Object.keys(TIPOS).filter(permitida).map(k => `<button class="t" data-n="${ps.indexOf(p)}" data-t="${k}">${{ consulta: 'Nueva consulta', pareja: 'Test de pareja', psicotecnico: 'Nuevo psicotécnico', reincorporacion: 'Vuelta al servicio', justificante: 'Justificante o baja' }[k]}</button>`).join('')}</div></details>`).join('') || (ps.length ? '<p>Nadie coincide con la búsqueda.</p>' : '');
    $$('#lista [data-t]').forEach(b => b.onclick = () => nuevoPara(b.dataset.t, ps[b.dataset.n].nombre)); };
  pinta(''); const b = $('#bus'); if (b) b.oninput = () => pinta(b.value);
}
function nuevoPara(k, nombre) {
  const p = pacientes().find(p => norm(p.nombre) === norm(nombre)), d = { nombre };
  for (const c of ['nac', 'placa', 'tel', 'ocup', 'rango']) { const x = p?.docs.find(x => dato(x, nombre, c)); if (x) d[c] = dato(x, nombre, c); }
  const antes = db.borradores[k], ed = db.editando[k]; db.borradores[k] = d; delete db.editando[k]; guardar(); ir(k);
  if (antes?.nombre && norm(antes.nombre) !== norm(nombre)) aviso('Tenías otro borrador a medias.', () => { db.borradores[k] = antes; if (ed) db.editando[k] = ed; }, 'Recuperarlo');
}
const CITAS = { Consulta: 'consulta', 'Test de pareja': 'pareja', 'Psicotécnico FBI': 'psicotecnico', 'Vuelta al servicio': 'reincorporacion' };
const filaCita = c => `<li><div><b>${esc(c.nombre)}</b><span class="muted">${esc(c.tipo)}, ${fHora(c.cuando)}${c.nota ? '. ' + esc(c.nota) : ''}${c.prof ? '. Atiende ' + esc(c.prof) : ''}</span></div>${c.hecha ? '' : `${permitida(CITAS[c.tipo]) ? `<button class="s" data-a="abre" data-id="${c.id}">Atender</button>` : ''}<button class="t" data-a="mueve" data-id="${c.id}">Cambiar</button>`}<button class="t" data-a="hecha" data-id="${c.id}">${c.hecha ? 'Reabrir' : 'Hecha'}</button><button class="t" data-a="borra" data-id="${c.id}">Borrar</button></li>`;
function accionesCita() {
  $$('[data-a]').forEach(b => b.onclick = () => {
    const c = db.citas.find(x => x.id === b.dataset.id), i = db.citas.indexOf(c);
    if (b.dataset.a === 'abre') return nuevoPara(CITAS[c.tipo], c.nombre);
    if (b.dataset.a === 'hecha') { c.hecha = !c.hecha; guardar(); pintar(); return; }
    if (b.dataset.a === 'mueve') { moviendo = c.id; dia = c.cuando.slice(0, 10); mes = dia.slice(0, 7); db.borradores.cita = { nombre: c.nombre, tipo: c.tipo, cuando: c.cuando, nota: c.nota, prof: c.prof || '' }; filtro = ''; guardar(); ir('agenda'); setTimeout(() => $('#c-cuando')?.focus(), 60); return; }
    if (moviendo === c.id) { moviendo = null; delete db.borradores.cita; }
    db.citas.splice(i, 1); guardar(); pintar(); aviso('Cita borrada.', () => db.citas.splice(i, 0, c));
  });
}
const pendientes = () => db.citas.filter(c => !c.hecha).sort((a, b) => a.cuando.localeCompare(b.cuando));
let dia = local().slice(0, 10), mes = dia.slice(0, 7), moviendo = null, filtro = ''; // día y mes a la vista, y cita que se está cambiando
const claseCita = c => 't-' + (CITAS[c.tipo] || 'consulta');
const elegirDia = d => { dia = d; mes = d.slice(0, 7); const b = db.borradores.cita ??= {}; b.cuando = d + 'T' + (b.cuando?.slice(11) || '18:00'); guardar(); };
function verAgenda() {
  const [a, m] = mes.split('-').map(Number), hoy = local().slice(0, 10), ini = new Date(a, m - 1, 1), hueco = (ini.getDay() + 6) % 7, total = Math.ceil((hueco + new Date(a, m, 0).getDate()) / 7) * 7;
  const profs = [...new Set([...db.equipo.map(m => m.nombre), ...db.citas.map(c => c.prof).filter(Boolean)])]; if (!profs.includes(filtro)) filtro = '';
  const porDia = db.citas.filter(c => !filtro || c.prof === filtro).reduce((o, c) => ((o[c.cuando.slice(0, 10)] ??= []).push(c), o), {});
  for (const l of Object.values(porDia)) l.sort((x, y) => x.cuando.localeCompare(y.cuando));
  const celdas = Array.from({ length: total }, (_, i) => {
    const d = local(new Date(a, m - 1, 1 - hueco + i)).slice(0, 10), l = porDia[d] || [], n = l.length > 3 ? 2 : 3;
    return `<button type="button" data-d="${d}" class="${d.slice(0, 7) === mes ? '' : 'fuera'} ${d === hoy ? 'hoy' : ''}" aria-pressed="${d === dia}" aria-label="${fFecha(d)}, ${l.length ? l.length + (l.length === 1 ? ' cita' : ' citas') : 'sin citas'}"><time>${+d.slice(8)}</time>${l.slice(0, n).map(c => `<span class="ev ${claseCita(c)} ${c.hecha ? 'no' : ''}">${esc(c.cuando.slice(11, 16))} ${esc(c.nombre)}</span>`).join('')}${l.length > n ? `<span class="mas">y ${l.length - n} más</span>` : ''}</button>`;
  }).join('');
  const delDia = porDia[dia] || [], v = db.borradores.cita || { cuando: dia + 'T18:00' };
  app.innerHTML = `<main class="w p"><h1>Agenda</h1><div class="calh"><h2 aria-live="polite">${ini.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</h2><button class="s" data-mes="-1">Anterior</button><button class="s" data-mes="0">Hoy</button><button class="s" data-mes="1">Siguiente</button></div>
  <div class="cal">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => `<span>${d}</span>`).join('')}${celdas}</div>
  <div class="row"><label for="filtro">Ver las citas de</label><select id="filtro" style="width:auto;max-width:100%"><option value="">Todo el equipo</option>${profs.map(n => `<option ${n === filtro ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div><div class="ley">${Object.keys(CITAS).map(t => `<span class="t-${CITAS[t]}"><i></i>${t}</span>`).join('')}</div>
  <div class="dos"><section><h2>${fFecha(dia)}</h2><br>${delDia.length ? `<ul class="l">${delDia.map(filaCita).join('')}</ul>` : '<p class="muted">No hay citas este día.</p>'}</section>
  <form novalidate><fieldset><legend>${moviendo ? 'Cambiar cita' : 'Nueva cita'}</legend>${[{ id: 'nombre', l: 'Paciente o agente', req: 1, list: 1 }, { id: 'tipo', l: 'Tipo', o: Object.keys(CITAS) }, { id: 'cuando', l: 'Fecha y hora', t: 'datetime-local', req: 1 }].map(c => campo(c, v)).join('')}<div class="f"><label for="c-prof">Profesional</label><select id="c-prof" data-k="prof"><option value="">Sin asignar</option>${profs.map(n => `<option ${n === (v.prof ?? db.ficha.nombre) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>${campo({ id: 'nota', l: 'Nota', t: 'text' }, v).replace('class="f ', 'class="f x ')}</fieldset><datalist id="lp">${[...new Set([...db.docs.flatMap(nombres), ...db.citas.map(c => c.nombre)])].map(n => `<option value="${esc(n)}">`).join('')}</datalist><p class="err" id="err" role="alert"></p><div class="row"><button>${moviendo ? 'Guardar cambios' : 'Añadir cita'}</button>${moviendo || v.sol ? '<button type="button" class="t" id="nomover">Cancelar</button>' : ''}</div></form></div></main>`;
  $$('[data-d]').forEach(b => b.onclick = () => { elegirDia(b.dataset.d); verAgenda(); $(`[data-d="${dia}"]`).focus({ preventScroll: true }); });
  $$('[data-mes]').forEach(b => b.onclick = () => { const n = +b.dataset.mes; if (n) mes = local(new Date(a, m - 1 + n, 1)).slice(0, 7); else elegirDia(hoy); verAgenda(); $(`[data-mes="${n}"]`).focus({ preventScroll: true }); });
  $('#filtro').onchange = e => { filtro = e.target.value; verAgenda(); $('#filtro').focus({ preventScroll: true }); };
  const f = $('form'); const sol = v.sol; f.oninput = () => { db.borradores.cita = { ...leer(f), ...(sol && { sol }) }; guardar(); };
  f.onsubmit = e => {
    e.preventDefault(); const d = leer(f); if (!d.nombre || !d.cuando) { $('#err').textContent = 'Hacen falta el nombre y la fecha.'; return; }
    const c = db.citas.find(c => c.id === moviendo), ok = c ? 'Cita cambiada.' : 'Cita añadida.';
    if (c) Object.assign(c, d); else { db.citas.push({ id: uid(), ...d }); if (sol) { db.solicitudes = db.solicitudes.filter(x => x.id !== sol); montarMenu(); } }
    moviendo = null; delete db.borradores.cita; dia = d.cuando.slice(0, 10); mes = dia.slice(0, 7); guardar(); verAgenda(); aviso(ok);
  };
  if ($('#nomover')) $('#nomover').onclick = () => { moviendo = null; delete db.borradores.cita; guardar(); verAgenda(); };
  accionesCita();
}
/* ---------- Equipo: cada miembro con su cargo y su firma ---------- */
const CARGOS = ['Jefe/a y psicólogo/a', 'Subjefe/a y seguridad', 'Psicólogo/a', 'Evaluador/a de agentes federales', 'Psicólogo/a en prácticas', 'Recepcionista'];
const iniciales = n => n.replace(/^(dra?|sra?|lic)\.?\s+/i, '').split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
// Quien atiende firma los documentos nuevos; los ya generados conservan su firma
function atiende(id) {
  const m = db.equipo.find(x => x.id === id), antes = db.yo;
  if (antes !== (m?.id || '')) { // cada cuenta conserva sus propios borradores
    if (antes) db.aparte[antes] = { borradores: db.borradores, editando: db.editando, examen: db.examen, testp: db.testp };
    const g = (m && db.aparte[id]) || {}; db.borradores = g.borradores || {}; db.editando = g.editando || {}; db.examen = g.examen || null; db.testp = g.testp || null; editaMiembro = moviendo = null; filtro = '';
  }
  db.yo = m ? id : '';
  for (const k of ['nombre', 'cargo', 'colegiado', 'firma']) db.ficha[k] = m?.[k] || '';
  if (m) for (const d of db.docs) if (!d.ficha.nombre) d.ficha = { ...db.ficha };
  guardar(); marca(); montarMenu();
}
const salir = async () => { delete db.sesion; atiende(''); if (nube) { enVivo = false; nube.para(); Object.assign(db, { docs: [], citas: [], solicitudes: [], equipo: [], permisos: {} }); marca(); montarMenu(); } ir('inicio'); if (nube) await nube.salir(); };
/* ---------- Contraseñas ----------
   Provisional: se comprueban en este navegador. Con la base de datos lo hará el servidor. */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function cifrar(clave, sal) {
  const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(clave), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: Uint8Array.from(sal.match(/../g), x => parseInt(x, 16)) }, k, 256));
}
const nuevaClave = async c => { const s = hex(crypto.getRandomValues(new Uint8Array(16))); return { s, h: await cifrar(c, s) }; };
const claveDe = m => m.clave || (Object.hasOwn(CLAVES, m.id) ? CLAVES[m.id] : null);
// Vale el nombre completo o solo el de pila, si nadie más lo comparte
const buscaUsuario = t => { const q = norm(t), l = db.equipo.filter(m => norm(m.nombre) === q), p = db.equipo.filter(m => norm(m.nombre).split(' ')[0] === q); return l.length === 1 ? l[0] : p.length === 1 ? p[0] : null; };
const entraDiscord = async b => { b.disabled = true; b.textContent = 'Abriendo Discord'; const { error } = await nube.entrar(); if (error) { b.disabled = false; b.textContent = 'Entrar con Discord'; $('#err').textContent = 'No se ha podido abrir Discord. Inténtalo otra vez.'; } };
let motivo = ''; // por qué no se ha podido entrar
function verEntrar() {
  if (nube) {
    app.innerHTML = `<div class="entra"><div><h1>Acceso del equipo</h1><p>Solo para el personal de ${esc(db.ficha.clinica || 'la consulta')}. Entra con la cuenta de Discord que tiene autorizada Jefatura.</p><p class="err claro" id="err" role="alert">${esc(motivo)}</p><div class="row acceso2"><button id="dc">Entrar con Discord</button><a class="b s" href="#inicio">Volver a la portada</a></div></div></div>`;
    $('#dc').onclick = e => entraDiscord(e.currentTarget); return;
  }
  app.innerHTML = `<div class="entra"><div><h1>Acceso del equipo</h1><p>Solo para el personal de ${esc(db.ficha.clinica || 'la consulta')}.</p><form class="acceso" novalidate><label for="u">Usuario</label><input id="u" name="username" autocomplete="username" autocapitalize="none" spellcheck="false"><label for="p">Contraseña</label><input id="p" name="password" type="password" autocomplete="current-password"><p class="err" id="err" role="alert"></p><div class="row"><button>Entrar</button><a class="b s" href="#inicio">Volver a la portada</a></div></form></div></div>`;
  const f = $('form'), bt = $('button', f);
  f.onsubmit = async e => {
    e.preventDefault(); const m = buscaUsuario($('#u').value), c = $('#p').value, err = $('#err'); err.textContent = '';
    if (!$('#u').value.trim() || !c) { err.textContent = 'Escribe tu usuario y tu contraseña.'; return; }
    bt.disabled = true; bt.textContent = 'Comprobando';
    let ok = false; try { const g = m && claveDe(m), h = await cifrar(c, g?.s || '00'.repeat(16)); ok = !!g && h === g.h; } catch { err.textContent = 'Este navegador no puede comprobar la contraseña. Abre la web con https.'; }
    if (!f.isConnected) return;
    bt.disabled = false; bt.textContent = 'Entrar';
    if (!ok) { err.textContent ||= 'El usuario o la contraseña no son correctos.'; $('#p').value = ''; $('#p').focus(); return; }
    db.sesion = 1; atiende(m.id); if (vista() === 'entrar') ir('inicio'); else pintar();
  };
}
/* ---------- Portada pública: servicios y petición de cita ---------- */
const FRANJAS = { Mañana: '11:00', Tarde: '17:00', Noche: '21:00' }, listaServicios = SERVICIOS.flatMap(g => g[1].map(x => x[0]));
let pedida = null; // última solicitud enviada desde esta página
const textoSolicitud = s => [`Solicitud de cita, ${db.ficha.clinica}`, `Nombre: ${s.nombre}`, `Teléfono: ${s.tel}`, s.discord && `Discord: ${s.discord}`, `Servicio: ${s.servicio}`, `Preferencia: ${fFecha(s.dia)}, ${s.franja.toLowerCase()}`, s.motivo && `Motivo: ${s.motivo}`].filter(Boolean).join('\n');
function verPortada() {
  const v = vista(), elegido = listaServicios[+(v.match(/^cita-(\d+)$/)?.[1] ?? -1)], hoy = local().slice(0, 10);
  const form = `<form class="pide" novalidate><fieldset>${[{ id: 'nombre', l: 'Nombre y apellidos', req: 1 }, { id: 'tel', l: 'Teléfono', t: 'tel', req: 1 }, { id: 'servicio', l: 'Servicio', o: listaServicios }, { id: 'discord', l: 'Usuario de Discord', h: 'Opcional' }, { id: 'dia', l: 'Día que prefieres', t: 'date', req: 1 }, { id: 'franja', l: 'Hora que prefieres', o: Object.keys(FRANJAS), d: 'Tarde' }, { id: 'motivo', l: 'Motivo de la visita', t: 'area', h: 'Opcional. Cuenta solo lo que quieras.' }].map(c => campo(c, { servicio: elegido })).join('')}</fieldset><p class="err" id="err" role="alert"></p><div class="row"><button>Pedir cita</button></div></form>`;
  const hecha = pedida && `<div class="box hecha" tabindex="-1" id="hecha">${nube ? `<h3>Solicitud enviada, ${esc(pedida.nombre.split(' ')[0])}</h3><p>La consulta la ha recibido y se pondrá en contacto contigo para confirmar la hora.</p>` : `<h3>Falta un paso, ${esc(pedida.nombre.split(' ')[0])}</h3><p>Copia tu solicitud y envíala a la consulta por Discord. Te responderán con la hora confirmada.</p>`}<pre>${esc(textoSolicitud(pedida))}</pre><div class="row"><button ${nube ? 'class="s"' : ''} id="copia">Copiar solicitud</button><button class="s" id="otra">Pedir otra cita</button></div></div>`;
  const grupo = i => { const [g, l] = SERVICIOS[i]; return `<section class="pan serv" id="s-servicios-${i}"><div class="ph"><h2>${icono(['charla', 'cerebro', 'documento'][i] || 'documento')}${g}</h2></div><ul>${l.map(([n, d]) => `<li><a href="#cita-${listaServicios.indexOf(n)}"><b>${n}</b><span class="muted">${d}</span><span class="pd">Pedir cita</span></a></li>`).join('')}</ul></section>`; };
  app.innerHTML = `<main class="dash pub">
  <section class="hero sala"><div class="dato"><h1>${esc(db.ficha.clinica || 'Psicología')}</h1><p>Un lugar tranquilo para hablar de lo que te pasa, con profesionales que te escuchan y te ayudan a seguir adelante.</p><div class="row"><a class="b" href="#cita">Pedir cita</a><a class="b s" href="#servicios">Ver servicios</a></div></div>
  <div class="hoyc"><ol class="pasos"><li>${icono('bandeja')}<div><b>Pide la cita</b><span class="muted">Elige el servicio y el día que te viene bien.</span></div></li><li>${icono('reloj')}<div><b>Te confirmamos la hora</b><span class="muted">Por teléfono o por Discord.</span></div></li><li>${icono('charla')}<div><b>Ven a la consulta</b><span class="muted">Lo que cuentes aquí es confidencial.</span></div></li></ol></div></section>
  <div class="dosc"><div class="grupos" id="s-servicios">${SERVICIOS.map((_, i) => grupo(i)).join('')}</div>
  <section class="pan pideb" id="s-cita"><div class="ph"><h2>${icono('agenda')}Pedir cita</h2></div>${hecha || form}</section></div></main>`;
  if (hecha) { $('#copia').onclick = () => copiar(textoSolicitud(pedida), 'Solicitud copiada.'); $('#otra').onclick = () => { pedida = null; verPortada(); $('#c-nombre').focus(); }; }
  else {
    const f = $('form.pide'); $('#c-dia').min = hoy;
    f.onsubmit = async e => {
      e.preventDefault(); const d = leer(f), mal = !d.nombre ? ['nombre', 'Escribe tu nombre.'] : !d.tel ? ['tel', 'Escribe un teléfono para poder avisarte.'] : !d.dia ? ['dia', 'Elige un día.'] : d.dia < hoy ? ['dia', 'Ese día ya ha pasado. Elige otro.'] : null;
      if (mal) { $('#err').textContent = mal[1]; $('#c-' + mal[0]).focus(); return; }
      if (nube) {
        const b = $('button', f); b.disabled = true; b.textContent = 'Enviando';
        try { await nube.pedir(d); } catch (x) { b.disabled = false; b.textContent = 'Pedir cita'; $('#err').textContent = x.code === '22023' ? 'Revisa los datos: hay alguno demasiado largo o una fecha a más de un año.' : x.code === '54000' ? 'Hay muchas solicitudes ahora mismo. Prueba dentro de un rato.' : 'No se ha podido enviar. Comprueba tu conexión e inténtalo otra vez.'; return; }
        pedida = d; if (f.isConnected) { verPortada(); $('#hecha').focus(); } return;
      }
      pedida = { id: uid(), creada: local(), ...d }; db.solicitudes.push(pedida); guardar(); montarMenu(); verPortada(); $('#hecha').focus();
    };
  }
}
/* ---------- Solicitudes de cita que llegan de la portada ---------- */
const filaSolicitud = s => `<li><div><b>${esc(s.nombre)}</b><span class="muted">${esc(s.servicio)}. Prefiere el ${fFecha(s.dia)}, ${esc(s.franja.toLowerCase())}. Tel. ${esc(s.tel)}${s.discord ? '. Discord: ' + esc(s.discord) : ''}</span>${s.motivo ? `<p>${esc(s.motivo)}</p>` : ''}</div><button class="s" data-so="da" data-id="${esc(s.id)}">Dar cita</button><button class="t" data-so="no" data-id="${esc(s.id)}">Descartar</button></li>`;
function verSolicitudes() {
  const l = [...db.solicitudes].sort((a, b) => a.creada.localeCompare(b.creada));
  app.innerHTML = `<main class="w p"><div><h1>Solicitudes</h1><p class="muted">Citas pedidas desde la portada. Al dar cita, la solicitud pasa a la agenda.</p></div>${l.length ? `<ul class="l">${l.map(filaSolicitud).join('')}</ul>` : '<p class="muted">No hay solicitudes por atender.</p>'}${nube ? '' : '<p class="box">De momento aquí solo salen las que se piden en este mismo navegador. Las de otros ordenadores te llegan por Discord, con el texto que copia el paciente.</p>'}</main>`;
  $$('[data-so]').forEach(b => b.onclick = () => {
    const s = db.solicitudes.find(x => x.id === b.dataset.id), i = db.solicitudes.indexOf(s);
    if (b.dataset.so === 'no') { db.solicitudes.splice(i, 1); guardar(); montarMenu(); pintar(); aviso('Solicitud descartada.', () => { db.solicitudes.splice(i, 0, s); montarMenu(); }); return; }
    moviendo = null; filtro = ''; dia = s.dia; mes = dia.slice(0, 7);
    db.borradores.cita = { nombre: s.nombre, tipo: CITA_DE[s.servicio] || 'Consulta', cuando: s.dia + 'T' + (FRANJAS[s.franja] || '18:00'), nota: `${s.servicio}. Tel. ${s.tel}`, sol: s.id };
    guardar(); ir('agenda'); setTimeout(() => $('#c-cuando')?.focus(), 60);
  });
}
const sinPermiso = () => { app.innerHTML = `<main class="w p"><h1>Tu rango no tiene acceso</h1><p>${esc(RANGOS[yo()?.rango]?.[0] || 'Tu cuenta')} no puede abrir este apartado. Jefatura puede cambiarlo en Rangos.</p><div><a class="b" href="#inicio">Volver al inicio</a></div></main>`; };
function verRangos() {
  const rs = Object.entries(RANGOS), n = r => db.equipo.filter(m => m.rango === r).length;
  app.innerHTML = `<main class="w p"><div class="head"><div><h1>Rangos</h1><p>Marca lo que puede hacer cada rango. Se aplica al momento. Jefatura siempre lo puede todo.</p></div><button class="s" id="orig">Volver a la propuesta inicial</button></div>
  <div class="scroll"><table class="rg"><thead><tr><th class="name">Permiso</th>${rs.map(([r, [t]]) => `<th>${t}<small>${n(r)} ${n(r) === 1 ? 'persona' : 'personas'}</small></th>`).join('')}</tr></thead><tbody>${PERMISOS.map(([p, t]) => `<tr><th class="name" scope="row">${t}</th>${rs.map(([r, [rt]]) => `<td><label><input type="checkbox" id="pm-${r}-${p}" data-r="${r}" data-p="${p}" aria-label="${rt}: ${t}" ${permisosDe(r).includes(p) ? 'checked' : ''} ${r === 'jefatura' ? 'disabled' : ''}></label></td>`).join('')}</tr>`).join('')}</tbody></table></div></main>`;
  $$('[data-r]').forEach(c => c.onchange = () => { const { r, p } = c.dataset; db.permisos[r] = c.checked ? [...permisosDe(r), p] : permisosDe(r).filter(x => x !== p); guardar(); if (!puede('rangos')) { montarMenu(); pintar(); } });
  $('#orig').onclick = () => { const a = db.permisos; db.permisos = nube ? Object.fromEntries(Object.entries(RANGOS).map(([r, x]) => [r, x[1]])) : {}; if (nube) db.permisos.jefatura = a.jefatura; guardar(); pintar(); aviso('Permisos restablecidos.', () => { db.permisos = a; }); };
}
let editaMiembro = null;
const foto = m => FOTOS[m.foto] || (/^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/.test(m.foto || '') ? m.foto : '');
const avatar = m => foto(m) ? `<img class="av" src="${foto(m)}" alt="">` : `<span class="av" aria-hidden="true">${esc(iniciales(m.nombre))}</span>`;
const alcanza = r => puede('rangos') || permisosDe(r).every(puede); // nadie reparte accesos que no tiene
const editable = m => puede('equipo') && alcanza(m.rango) || puede('rangos');
const accesos = m => { const p = permisosDe(m.rango), si = PERMISOS.filter(x => p.includes(x[0])), no = PERMISOS.filter(x => !p.includes(x[0])); return `<div class="ac"><h4>Accesos</h4><ul>${si.map(x => `<li>${x[1]}</li>`).join('')}</ul>${no.length ? `<details><summary>Sin acceso a ${no.length}</summary><ul class="noac">${no.map(x => `<li>${x[1]}</li>`).join('')}</ul></details>` : ''}</div>`; };
// Reduce la foto elegida para que quepa en el navegador
const leerFoto = async f => { const b = await createImageBitmap(f), l = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 320; c.getContext('2d').drawImage(b, (b.width - l) / 2, Math.min((b.height - l) / 2, b.height * .1), l, l, 0, 0, 320, 320); return c.toDataURL('image/jpeg', .85); };
const tarjeta = (m, acc) => `<article class="mb ${m.id === db.yo ? 'yo' : ''}">${avatar(m)}<div><h3>${esc(m.nombre)}</h3><p>${esc(m.cargo)}</p><p><span class="rango">${esc(RANGOS[m.rango]?.[0] || 'Sin rango')}</span>${m.id === db.yo ? ' <b class="ahora">Tu cuenta</b>' : ''}</p>${m.colegiado ? `<p class="muted">Col. ${esc(m.colegiado)}</p>` : ''}</div>${acc ? accesos(m) + (editable(m) ? `<div class="row"><button class="s" data-e="edita" data-id="${esc(m.id)}">Editar</button><button class="t" data-e="quita" data-id="${esc(m.id)}">Quitar</button></div>` : '') : ''}</article>`;
function verEquipo() {
  const v = db.borradores.miembro || {}, gest = puede('equipo');
  app.innerHTML = `<main class="w p"><div><h1>Equipo</h1><p class="muted">Cada persona entra con su cuenta. El cargo sale en su firma y el rango decide qué puede hacer.</p></div>
  ${db.equipo.length ? `<div class="eq fichas">${db.equipo.map(m => tarjeta(m, 1)).join('')}</div>` : '<p class="box">Todavía no hay nadie en el equipo. Añade a la primera persona.</p>'}
  ${gest ? `<form novalidate><fieldset><legend>${editaMiembro ? 'Editar miembro' : 'Añadir al equipo'}</legend>${[{ id: 'nombre', l: 'Nombre y apellidos', req: 1 }, { id: 'cargo', l: 'Cargo', req: 1, h: 'Elige uno o escribe el que quieras' }, { id: 'rango', l: 'Rango', o: Object.entries(RANGOS).filter(([r]) => alcanza(r)).map(r => r[1][0]), d: 'Recepción', h: 'Decide qué puede ver y hacer' }, { id: 'colegiado', l: 'Número de colegiado' }, { id: 'firma', l: 'Firma', h: 'Vacía: se usa el nombre' }].map(c => campo(c, v)).join('')}<div class="f"><label for="c-foto">Foto</label><input type="file" id="c-foto" accept="image/*"><span class="hint">${editaMiembro ? 'Vacía: se queda la que hay' : 'Vacía: salen las iniciales'}</span></div>${nube ? campo({ id: 'discord', l: 'ID de Discord', req: 1, h: 'El número largo. En Discord: clic derecho en la persona y Copiar ID de usuario' }, v) : `<div class="f"><label for="c-clave">Contraseña${editaMiembro ? '' : ' *'}</label><input type="password" id="c-clave" autocomplete="new-password"><span class="hint">${editaMiembro ? 'Vacía: se queda la que hay' : 'Mínimo 8 caracteres'}. De momento vale solo en este navegador.</span></div>`}</fieldset><datalist id="lc">${CARGOS.map(c => `<option value="${c}">`).join('')}</datalist><p class="err" id="err" role="alert"></p><div class="row"><button>${editaMiembro ? 'Guardar cambios' : 'Añadir'}</button>${editaMiembro ? '<button type="button" class="t" id="noedita">Cancelar</button>' : ''}</div></form>` : ''}</main>`;
  if (!gest) return;
  $('#c-cargo').setAttribute('list', 'lc');
  const f = $('form'), fin = () => { editaMiembro = null; delete db.borradores.miembro; guardar(); };
  f.oninput = () => { db.borradores.miembro = leer(f); guardar(); };
  f.onsubmit = async e => {
    e.preventDefault(); const d = leer(f), arch = $('#c-foto').files[0], clave = $('#c-clave')?.value; if (!d.nombre || !d.cargo) { $('#err').textContent = 'Hacen falta el nombre y el cargo.'; return; }
    d.rango = Object.keys(RANGOS).find(r => RANGOS[r][0] === d.rango); const sola = !db.equipo.some(x => x.rango === 'jefatura' && x.id !== editaMiembro);
    if (sola && d.rango !== 'jefatura') { $('#err').textContent = 'Tiene que haber al menos una persona con rango de Jefatura.'; return; }
    if (nube && !/^\d{17,20}$/.test(d.discord)) { $('#err').textContent = 'El ID de Discord son solo números, entre 17 y 20.'; $('#c-discord').focus(); return; }
    if (nube && db.equipo.some(x => x.discord === d.discord && x.id !== editaMiembro)) { $('#err').textContent = 'Ese ID de Discord ya es de otra persona del equipo.'; return; }
    if (!nube && (clave ? clave.length < 8 : !editaMiembro)) { $('#err').textContent = 'La contraseña necesita al menos 8 caracteres.'; $('#c-clave').focus(); return; }
    if (clave) d.clave = await nuevaClave(clave);
    if (arch) try { d.foto = await leerFoto(arch); } catch { $('#err').textContent = 'No se ha podido leer la foto. Prueba con una imagen JPG o PNG.'; return; }
    const m = db.equipo.find(x => x.id === editaMiembro), nuevo = m || { id: uid() }; Object.assign(nuevo, d); if (!m) db.equipo.push(nuevo);
    fin(); if (nuevo.id === db.yo || !db.yo) atiende(nuevo.id); pintar(); aviso(m ? 'Cambios guardados.' : 'Añadido al equipo.');
  };
  if (editaMiembro) $('#noedita').onclick = () => { fin(); verEquipo(); };
  $$('[data-e]').forEach(b => b.onclick = () => {
    const m = db.equipo.find(x => x.id === b.dataset.id), i = db.equipo.indexOf(m), era = db.yo;
    if (b.dataset.e === 'edita') { editaMiembro = m.id; const { id, foto, clave, ...d } = m; d.rango = RANGOS[d.rango]?.[0]; db.borradores.miembro = d; guardar(); verEquipo(); $('#c-nombre').focus(); return; }
    if (m.rango === 'jefatura' && !db.equipo.some(x => x !== m && x.rango === 'jefatura')) { aviso('No puedes quitar a la única persona de Jefatura.'); return; }
    db.equipo.splice(i, 1); if (editaMiembro === m.id) fin(); if (era === m.id) atiende(''); guardar(); pintar();
    aviso('Miembro quitado.', () => { db.equipo.splice(i, 0, m); if (era === m.id) atiende(m.id); });
  });
}
function verFicha() {
  app.innerHTML = `<main class="w p"><div><h1>Ajustes</h1><p class="muted">El nombre sale en la cabecera, los documentos y los anuncios. Se guarda al escribir.</p></div><form><fieldset><legend>Empresa</legend>${campo({ id: 'clinica', l: 'Nombre de la empresa' }, db.ficha)}</fieldset></form>
  <section class="box"><h2>Copia de seguridad</h2><p>${nube ? 'Los datos están en la base de datos del equipo. Descarga una copia de vez en cuando. Al cargarla se añaden los documentos y las citas que falten.' : 'Los datos viven solo en este navegador. Descarga una copia para llevarlos a otro ordenador.'}</p><div class="row"><button id="exp">Descargar copia</button><button class="s" id="impb">Cargar copia</button><input type="file" id="imp" accept=".json,application/json" hidden></div></section></main>`;
  $('form').onsubmit = e => e.preventDefault();
  $('form').oninput = () => { db.ficha.clinica = $('#c-clinica').value.trim(); guardar(); marca(); };
  $('#exp').onclick = () => bajar('gabinete-copia.json', new Blob([JSON.stringify(db)], { type: 'application/json' }));
  $('#impb').onclick = () => $('#imp').click();
  $('#imp').onchange = async e => { try { const n = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(n.docs) || !Array.isArray(n.citas) || !Array.isArray(n.equipo ?? []) || !n.docs.every(d => TIPOS[d.tipo] && d.d && d.ficha && /^[a-z0-9]+$/.test(d.id) && /^[\d-]+$/.test(d.ref)) || !n.citas.every(c => /^[a-z0-9]+$/.test(c.id))) throw 0; if (nube) { const falta = (l, m) => m.filter(x => !l.some(y => y.id === x.id)), d = falta(db.docs, n.docs), c = falta(db.citas, n.citas); db.docs.push(...d); db.citas.push(...c); guardar(); pintar(); aviso(`Añadidos ${d.length} documentos y ${c.length} citas.`); return; }
    const a = db, era = db.yo; db = { ...vacio(), ...n, sesion: 1, yo: '' }; for (const k of ['borradores', 'editando']) db[k] = {}; db.examen = db.testp = null; atiende(db.equipo.some(m => m.id === era) ? era : ''); marca(); montarMenu(); pintar(); aviso('Copia cargada.', () => { db = a; marca(); montarMenu(); }); } catch { aviso('Ese archivo no es una copia válida.'); } };
}
function verBanco() {
  app.innerHTML = `<main class="w p"><div><h1>Banco de preguntas</h1><p class="muted">${PREGUNTAS.length} preguntas con sus puntuaciones: 3 correcta, 2 aceptable, 1 poco adecuada, 0 incompatible. No lo enseñes a los agentes.</p></div>${Object.entries(COMPETENCIAS).map(([c, n]) => `<section><h2>${n}</h2><br>${PREGUNTAS.filter(q => q[0] === c).map(q => `<details><summary>${esc(q[1])}</summary><ul class="pts">${q.slice(2).map((o, i) => `<li><b>${3 - i}</b><span>${esc(o)}</span></li>`).join('')}</ul></details>`).join('')}</section>`).join('')}</main>`;
}
const comandos = () => { const c = db.ficha.clinica || 'El gabinete'; return [`/ems [${c}] Consulta de psicología abierta. Atendemos con y sin cita.`, `/ems [${c}] Hoy se realizan psicotécnicos para agentes federales. Acudid con vuestra placa.`, `/ems [${c}] La consulta cierra por hoy. Gracias por vuestra confianza.`]; };
function verAnuncios() {
  app.innerHTML = `<main class="w p"><div><h1>Anuncios</h1><p class="muted">Copia el texto y pégalo en el chat del servidor.</p></div><ul class="l">${comandos().map((c, i) => `<li><div>${esc(c)}</div><button class="s" data-c="${i}">Copiar</button></li>`).join('')}</ul></main>`;
  $$('[data-c]').forEach(b => b.onclick = () => copiar(comandos()[b.dataset.c], 'Anuncio copiado.'));
}
// Avisos según el rango: [título, detalle, vista]
function avisos() {
  const ya = local(), hoy = ya.slice(0, 10), l = [], plural = (n, u, v) => n + ' ' + (n === 1 ? u : v);
  if (puede('visto')) for (const d of db.docs.filter(d => d.revisar && veDoc(d))) l.push(['Informe por revisar', `${deQuien(d)}, hecho por ${d.ficha.nombre}`, 'doc-' + d.id]);
  if (puede('agenda')) for (const s of db.solicitudes) l.push(['Solicitud de cita', `${s.nombre}, ${s.servicio}`, 'solicitudes']);
  if (puede('agenda')) { const n = db.citas.filter(c => !c.hecha && c.cuando < ya).sort((a, b) => a.cuando.localeCompare(b.cuando)); for (const c of n) l.push(['Cita sin cerrar', `${c.nombre}, ${fHora(c.cuando)}`, 'dia-' + c.cuando.slice(0, 10)]); }
  // Solo cuenta el último certificado de cada agente
  const vistos = new Set();
  for (const d of db.docs.filter(d => d.tipo === 'psicotecnico' && veDoc(d)).sort((a, b) => b.creado.localeCompare(a.creado))) {
    const k = norm(d.d.nombre); if (vistos.has(k)) continue; vistos.add(k); if (d.d.final === 'No apto') continue;
    const cad = sumaMeses(d.creado, parseInt(d.d.val)).slice(0, 10), dias = Math.round((aFecha(cad) - aFecha(hoy)) / 864e5);
    if (dias <= 30) l.push([dias < 0 ? 'Certificado caducado' : 'Certificado a punto de caducar', `${d.d.nombre}, ${dias < 0 ? 'caducó el ' + fFecha(cad) : dias ? 'quedan ' + plural(dias, 'día', 'días') : 'caduca hoy'}`, 'doc-' + d.id]);
  }
  for (const [k, T] of Object.entries(TIPOS)) if (permitida(k) && db.borradores[k]?.nombre) l.push(['Borrador a medias', `${T.n}: ${db.borradores[k].nombre}`, k]);
  if (db.testp && puede('consulta')) l.push(['Test de pareja a medias', `${db.testp.d.nombre} y ${db.testp.d.nombre2}`, 'test']);
  if (db.examen && puede('federal')) l.push(['Examen a medias', db.examen.d.nombre, 'examen']);
  return l;
}
const lunes = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7);
const nCitas = n => `${n} ${n === 1 ? 'cita' : 'citas'}`;
const ICONOS = {
  agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 2.8v4M16 2.8v4M8 14h3M8 17h6"/>',
  bandeja: '<path d="M3.5 13.5 6 5.5h12l2.5 8v5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM3.5 13.5H8l1.5 3h5l1.5-3h4.5"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c.8-4 4-6 8-6s7.200 2 8 6"/>',
  documento: '<path d="M6 3h8l4.500 4.500V21H6zM14 3v5h4.500M9 13h6M9 16.500h6"/>',
  reloj: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  charla: '<path d="M4 5h12v8H9l-3.500 3v-3H4zM18.500 9H20.500v8h-1.500v3l-3.500-3H11"/>',
  cerebro: '<path d="M12 4.500c-1.500-2-5-1.500-5.500 1-2 .5-3 2.800-2 4.500-1.300 1.500-.8 4 1 4.800.2 2.500 3.500 3.700 5.200 2.200.6 1.500 1.300 2.500 1.300 4M12 4.500V17M12 4.500c1.500-2 5-1.500 5.500 1 2 .5 3 2.800 2 4.500 1.300 1.500.8 4-1 4.800-.2 2.500-3.500 3.700-5.200 2.200M8 9.500c1.300 0 2 .8 2 2M16 9.500c-1.300 0-2 .8-2 2"/>'
};
const icono = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n]}</svg>`;
// Cuánto falta para la siguiente cita: [frase, [[cifra, unidad], ...]]
const falta = c => {
  const m = Math.round((aFecha(c) - Date.now()) / 6e4), d = Math.round((aFecha(c.slice(0, 10)) - aFecha(local().slice(0, 10))) / 864e5), h = Math.floor(m / 60);
  return m < 1 ? ['Tu siguiente cita es', [['Ahora', '']]] : d === 1 ? ['Tu siguiente cita es mañana a las', [[c.slice(11, 16), '']]] : d ? ['Tu siguiente cita es dentro de', [[d, 'días']]] : ['Tu siguiente cita empieza en', h ? [[h, 'h'], ...(m % 60 ? [[m % 60, 'min']] : [])] : [[m, 'min']]];
};
const cifra = l => l.map(([n, u]) => `<span>${n}</span>${u ? `<small>${u}</small>` : ''}`).join('');
let porMeses = false, cuenta; // tramo de la gráfica y reloj de la siguiente cita
// Citas agrupadas: doce semanas (tres por venir) o seis meses
function tramos() {
  const h = new Date(), corto = (f, o) => f.toLocaleDateString('es-ES', o), l = porMeses
    ? [-4, -3, -2, -1, 0, 1].map(k => { const a = new Date(h.getFullYear(), h.getMonth() + k, 1); return { k, a, b: new Date(a.getFullYear(), a.getMonth() + 1, 0), t: corto(a, { month: 'short' }), largo: corto(a, { month: 'long', year: 'numeric' }) }; })
    : [-8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3].map(k => { const z = lunes(h), a = new Date(z.getFullYear(), z.getMonth(), z.getDate() + 7 * k), b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6), o = { day: 'numeric', month: 'short' }; return { k, a, b, t: corto(a, o), largo: `Del ${corto(a, o)} al ${corto(b, o)}` }; });
  for (const x of l) { const a = local(x.a).slice(0, 10), b = local(x.b).slice(0, 10); x.n = db.citas.filter(c => c.cuando.slice(0, 10) >= a && c.cuando.slice(0, 10) <= b).length; }
  return l;
}
function pintaGrafica() {
  const caja = $('#gr'); if (!caja) return;
  const l = tramos(), w = caja.clientWidth, h = w < 520 ? 250 : 320, m = { i: 28, d: 18, a: 26, b: 30 }, tope = Math.max(4, Math.ceil(Math.max(...l.map(x => x.n)) / 2) * 2), X = i => m.i + (w - m.i - m.d) * i / (l.length - 1), Y = n => m.a + (h - m.a - m.b) * (1 - n / tope), hoyI = l.findIndex(x => !x.k);
  const curva = l.map((x, i) => { if (!i) return `M${X(0)},${Y(x.n)}`; const c = (X(i - 1) + X(i)) / 2; return `C${c},${Y(l[i - 1].n)} ${c},${Y(x.n)} ${X(i)},${Y(x.n)}`; }).join(''), salto = w < 520 && !porMeses ? 3 : w < 760 && !porMeses ? 2 : 1;
  caja.innerHTML = `<svg width="${w}" height="${h}" tabindex="0" role="img" aria-label="Citas ${porMeses ? 'por mes' : 'por semana'}. ${l.map(x => `${x.largo}: ${nCitas(x.n)}`).join('. ')}"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5fc4" stop-opacity=".42"/><stop offset="1" stop-color="#7a4bff" stop-opacity="0"/></linearGradient><linearGradient id="gl"><stop offset="0" stop-color="#8f7bff"/><stop offset="1" stop-color="#ff6ac8"/></linearGradient></defs>
  ${[0, tope / 2, tope].map(n => `<line x1="${m.i}" x2="${w - m.d}" y1="${Y(n)}" y2="${Y(n)}" class="rj"/><text x="${m.i - 10}" y="${Y(n) + 4}" text-anchor="end">${n}</text>`).join('')}
  <path d="${curva}L${X(l.length - 1)},${Y(0)}L${X(0)},${Y(0)}Z" fill="url(#ga)"/><path d="${curva}" fill="none" stroke="url(#gl)" stroke-width="7" opacity=".22"/><path d="${curva}" fill="none" stroke="url(#gl)" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="${X(hoyI)}" x2="${X(hoyI)}" y1="${m.a - 6}" y2="${Y(0)}" class="hoyl"/><text x="${X(hoyI)}" y="13" text-anchor="middle" class="hoyt">${porMeses ? 'Este mes' : 'Esta semana'}</text>
  ${l.map((x, i) => (l.length - 1 - i) % salto ? '' : `<text x="${X(i)}" y="${h - 8}" text-anchor="${i === l.length - 1 ? 'end' : i ? 'middle' : 'start'}">${x.t}</text>`).join('')}
  <circle cx="${X(hoyI)}" cy="${Y(l[hoyI].n)}" r="5.5" class="pto"/><g id="cur" hidden><line y1="${m.a}" y2="${Y(0)}" class="cul"/><circle r="6" class="pto"/></g></svg><div class="tip" hidden></div>`;
  const sv = $('svg', caja), g = $('#cur'), tip = $('.tip', caja); let act = hoyI;
  const pon = i => { act = Math.max(0, Math.min(l.length - 1, i)); const x = X(act), y = Y(l[act].n); g.removeAttribute('hidden'); const li = $('line', g), ci = $('circle', g); li.setAttribute('x1', x); li.setAttribute('x2', x); ci.setAttribute('cx', x); ci.setAttribute('cy', y); tip.hidden = false; tip.innerHTML = `<b>${nCitas(l[act].n)}</b><span>${l[act].largo}</span>`; tip.style.left = Math.max(80, Math.min(w - 80, x)) + 'px'; tip.style.top = y - 14 + 'px'; };
  const quita = () => { g.setAttribute('hidden', ''); tip.hidden = true; };
  sv.onpointermove = sv.onpointerdown = e => pon(Math.round((e.clientX - sv.getBoundingClientRect().left - m.i) / (w - m.i - m.d) * (l.length - 1)));
  sv.onpointerleave = sv.onblur = quita; sv.onfocus = () => sv.matches(':focus-visible') && pon(act);
  sv.onkeydown = e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); pon(act + k); } };
}
addEventListener('resize', () => { const c = $('#gr'); if (c && c.clientWidth !== $('svg', c)?.clientWidth) pintaGrafica(); });
// Anillo partido por tipos: [texto, cantidad, clase de color]
function anillo(l, titulo) {
  const t = l.reduce((a, x) => a + x[1], 0), L = 2 * Math.PI * 52, hueco = l.filter(x => x[1]).length > 1 ? 4 : 0; let p = 0;
  return `<div class="ani"><svg viewBox="0 0 130 130" role="img" aria-label="${titulo}: ${l.map(x => `${x[0]}, ${x[1]}`).join('; ')}"><circle cx="65" cy="65" r="52" class="base"/>${l.map(([n, c, k]) => { if (!c) return ''; const a = c / t * L, o = `<circle cx="65" cy="65" r="52" class="${k}" stroke-dasharray="${Math.max(1, a - hueco)} ${L}" stroke-dashoffset="${-p}"><title>${n}: ${c}</title></circle>`; p += a; return o; }).join('')}</svg><div><strong>${t}</strong><span>${titulo}</span></div></div><ul class="lg">${l.map(([n, c, k]) => `<li class="${k}"><i></i><span>${n}</span><b>${c}</b></li>`).join('')}</ul>`;
}
function verInicio() {
  const ahora = new Date(), h = ahora.getHours(), s = h < 6 || h >= 21 ? 'Buenas noches' : h < 14 ? 'Buenos días' : 'Buenas tardes', hoy = local().slice(0, 10), mesAct = hoy.slice(0, 7), ag = puede('agenda'), p = pendientes(), av = avisos(), docs = db.docs.filter(veDoc), pac = permitida('pacientes') ? pacientes() : [];
  const deHoy = db.citas.filter(c => c.cuando.slice(0, 10) === hoy).sort((a, b) => a.cuando.localeCompare(b.cuando)), quedan = deHoy.filter(c => !c.hecha).length, l0 = lunes(ahora), fin = local(new Date(l0.getFullYear(), l0.getMonth(), l0.getDate() + 7)).slice(0, 10), ini = local(l0).slice(0, 10), semanaAct = db.citas.filter(c => c.cuando >= ini && c.cuando < fin), sig = p.find(c => c.cuando >= local());
  const mesDe = k => local(new Date(ahora.getFullYear(), ahora.getMonth() + k, 1)).slice(0, 7), porMes = [-5, -4, -3, -2, -1, 0].map(k => docs.filter(d => d.creado.slice(0, 7) === mesDe(k)).length), delMes = porMes[5], dif = delMes - porMes[4];
  const nombre = db.ficha.nombre ? esc(db.ficha.nombre.replace(/^(dra?|sra?|lic)\.?\s+/i, '').split(' ')[0]) : '', saludo = s + (nombre && ', ' + nombre), hechas = deHoy.length - quedan;
  // Lo primero que se ve: la cuenta atrás de la siguiente cita o, si no hay, el dato que toque
  const [frase, dato] = sig ? falta(sig.cuando) : ag ? ['Por delante tienes', [[0, 'citas']]] : ['Tienes a la vista', [[docs.length, docs.length === 1 ? 'documento' : 'documentos']]];
  const hechos = ag ? [[quedan, 'por atender hoy', 'dia-' + hoy], [db.solicitudes.length, db.solicitudes.length === 1 ? 'solicitud de cita' : 'solicitudes de cita', 'solicitudes'], [semanaAct.length, 'citas esta semana', 'agenda']] : permitida('pacientes') ? [[pac.length, 'con expediente', 'pacientes'], [delMes, 'documentos este mes', 'pacientes'], [av.length, 'avisos', 'inicio']] : [];
  const tipos = Object.entries(CITAS).map(([t, k]) => [t, db.citas.filter(c => c.tipo === t && c.cuando.slice(0, 7) === mesAct).length, 't-' + k]);
  const psi = docs.filter(d => d.tipo === 'psicotecnico'), dict = [['Apto', 'd-si'], ['Apto con reservas', 'd-re'], ['No apto', 'd-no']].map(([t, k]) => [t, psi.filter(d => d.d.final === t).length, k]), media = psi.length ? Math.round(psi.reduce((a, d) => a + (d.d.pct || 0), 0) / psi.length) : 0;
  const dias7 = [0, 1, 2, 3, 4, 5, 6].map(i => { const f = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i), d = local(f).slice(0, 10), l = db.citas.filter(c => c.cuando.slice(0, 10) === d).sort((a, b) => a.cuando.localeCompare(b.cuando)); return `<button type="button" data-s="${d}" class="${i ? '' : 'hoy'}" aria-label="${fFecha(d)}, ${l.length ? nCitas(l.length) : 'sin citas'}"><span class="d7"><b>${f.getDate()}</b><span>${i ? f.toLocaleDateString('es-ES', { weekday: 'long' }) : 'hoy'}</span></span>${l.slice(0, 3).map(c => `<span class="blo ${claseCita(c)} ${c.hecha ? 'no' : ''}"><b>${esc(c.cuando.slice(11, 16))}</b>${esc(c.nombre)}</span>`).join('') || '<span class="libre">Libre</span>'}${l.length > 3 ? `<span class="libre">y ${l.length - 3} más</span>` : ''}</button>`; }).join('');
  app.innerHTML = `<main class="dash">
  <section class="sala">
    <div class="dato"><button type="button" class="sw" id="abrir" role="switch" aria-checked="${!!db.abierto}"><i></i>Consulta ${db.abierto ? 'abierta' : 'cerrada'}</button>
    <h1>${saludo}. <span id="frase">${frase}</span></h1><div class="num1" id="falta">${cifra(dato)}</div>
    ${sig ? `<h2>${esc(sig.nombre)}</h2><p>${esc(sig.tipo)}, ${sig.cuando.slice(0, 10) === hoy ? '' : fFecha(sig.cuando.slice(0, 10)) + ', '}a las ${esc(sig.cuando.slice(11, 16))}.${sig.prof ? ` Atiende ${esc(sig.prof)}.` : ''}${sig.nota ? ' ' + esc(sig.nota) : ''}</p><div class="row">${permitida(CITAS[sig.tipo]) ? `<button data-a="abre" data-id="${sig.id}">Atender</button>` : ''}<button class="s" data-a="mueve" data-id="${sig.id}">Cambiar</button></div>` : `<div class="row">${ag ? '<a class="b" href="#agenda">Nueva cita</a>' : ''}</div>`}</div>
    ${hechos.length ? `<div class="hoyc">${ag ? `<div class="avz"><b>Hoy</b><span>${deHoy.length ? `${hechas} de ${deHoy.length} citas hechas` : 'Sin citas'}</span></div><div class="carril" aria-hidden="true"><i style="--f:${deHoy.length ? Math.max(4, hechas / deHoy.length * 100) : 4}%"></i></div>` : ''}<div class="hechos">${hechos.map(([n, t, v]) => `<a href="#${v}"><strong>${n}</strong><span>${t}</span></a>`).join('')}</div></div>` : ''}
  </section>
  <div class="pans">
  ${ag ? `<section class="pan g3"><div class="ph"><h2>Próximos siete días</h2><a href="#agenda">Ver el mes</a></div><div class="d7s">${dias7}</div></section>
  <section class="pan g2"><div class="ph"><h2>Citas</h2><div class="seg" role="group" aria-label="Agrupar"><button type="button" data-g="" aria-pressed="${!porMeses}">Semanas</button><button type="button" data-g="1" aria-pressed="${porMeses}">Meses</button></div></div><div id="gr"></div></section>
  <section class="pan"><div class="ph"><h2>Tipos de cita</h2></div>${anillo(tipos, 'Este mes')}</section>` : ''}
  <section class="pan"><div class="ph"><h2>Necesita tu atención</h2>${av.length ? `<span class="num">${av.length}</span>` : ''}</div>${av.length ? `<ul class="la">${av.slice(0, 5).map(([t, d, x]) => `<li><a href="#${x}">${icono(/Cita/.test(t) ? 'reloj' : /Solicitud/.test(t) ? 'bandeja' : 'documento')}<span><b>${esc(t)}</b><span class="muted">${esc(d)}</span></span></a></li>`).join('')}</ul>${av.length > 5 ? `<p class="muted">Y ${av.length - 5} más.</p>` : ''}` : '<p class="muted">Todo al día. Aquí saldrán las citas sin cerrar, los informes por revisar y los certificados que caducan.</p>'}</section>
  ${permitida('pacientes') ? `<section class="pan"><div class="ph"><h2>Documentos</h2><a href="#pacientes">Ver todos</a></div>${docs.length ? `<p class="muted">${delMes} este mes, ${dif ? `${Math.abs(dif)} ${dif > 0 ? 'más' : 'menos'} que el pasado` : 'igual que el pasado'}.</p>` : ''}${docs.length ? `<ul class="la">${[...docs].sort((a, b) => !!b.revisar - !!a.revisar).slice(0, 5).map(d => `<li><a href="#doc-${d.id}"><i class="ini">${esc(iniciales(deQuien(d)))}</i><span><b>${esc(deQuien(d))}</b><span class="muted">${esc(tituloDoc(d))}${d.revisar ? '. <strong>Pendiente de visto bueno</strong>' : ''}</span></span></a></li>`).join('')}</ul>` : '<p class="muted">Aquí aparecerán los informes y certificados que generes.</p>'}</section>` : ''}
  ${puede('federal') || puede('verfed') ? `<section class="pan"><div class="ph"><h2>Psicotécnicos FBI</h2></div>${psi.length ? `<div class="med"><strong>${media}%</strong><span class="muted">Nota media de ${psi.length} ${psi.length === 1 ? 'examen' : 'exámenes'}</span></div><div class="par2" aria-hidden="true">${dict.filter(x => x[1]).map(x => `<i class="${x[2]}" style="flex:${x[1]}"></i>`).join('')}</div><ul class="lg">${dict.map(([n, c, k]) => `<li class="${k}"><i></i><span>${n}</span><b>${c}</b></li>`).join('')}</ul>` : '<p class="muted">Todavía no hay ningún psicotécnico.</p>'}</section>` : ''}
  ${ag && db.equipo.length ? `<section class="pan ${permitida('pacientes') ? 'g3' : 'g2'}"><div class="ph"><h2>El equipo esta semana</h2><a href="#equipo">Ver equipo</a></div><ul class="eqs">${db.equipo.map(m => { const l = semanaAct.filter(c => c.prof === m.nombre), n = l.length, he = l.filter(c => c.hecha).length; return `<li>${avatar(m)}<div><b>${esc(m.nombre)}</b><span class="muted">${esc(m.cargo)}</span><span class="car">${n ? `${nCitas(n)}, ${he} ${he === 1 ? 'hecha' : 'hechas'}` : 'Sin citas'}</span></div></li>`; }).join('')}</ul></section>` : ''}
  </div></main>`;
  $$('[data-s]').forEach(b => b.onclick = () => ir('dia-' + b.dataset.s));
  $$('[data-g]').forEach(b => b.onclick = () => { porMeses = !!b.dataset.g; $$('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintaGrafica(); });
  $('#abrir').onclick = () => { db.abierto = !db.abierto; guardar(); const b = $('#abrir'); b.setAttribute('aria-checked', db.abierto); b.lastChild.textContent = `Consulta ${db.abierto ? 'abierta' : 'cerrada'}`; };
  clearInterval(cuenta); cuenta = setInterval(() => { const f = $('#falta'); if (f && sig) { const [t, l] = falta(sig.cuando); f.innerHTML = cifra(l); $('#frase').textContent = t; } }, 3e4);
  pintaGrafica(); accionesCita();
}

/* ---------- Navegación ---------- */
let tt, ta = 0; function aviso(m, deshacer, txt = 'Deshacer') { ta = Date.now(); const t = $('#toast'); clearTimeout(tt); t.innerHTML = `<span>${esc(m)}</span>`; if (deshacer) { const b = document.createElement('button'); b.className = 't'; b.textContent = txt; b.onclick = () => { deshacer(); guardar(); t.hidden = true; pintar(); }; t.append(b); } t.hidden = false; tt = setTimeout(() => t.hidden = true, deshacer ? 8000 : 3500); }
const vista = () => location.hash.slice(1) || 'inicio';
const ir = h => { if (vista() === h) pintar(); else location.hash = h; };
const marca = () => { $('#marca').textContent = db.ficha.clinica || 'Gabinete psicológico'; const m = yo(); $('#quien').innerHTML = m ? `<span><b>${esc(m.nombre)}</b>${esc(RANGOS[m.rango]?.[0] || 'Sin rango')}</span><button class="s" type="button" id="salir">Salir</button>` : ''; if (m) $('#salir').onclick = salir; };
const visita = () => (nube || db.equipo.length > 0) && !yo(); // nadie del equipo ha entrado
// Categorías del menú lateral: [nombre, [[vista, texto], ...]]
const MENU = [
  ['Consulta', [['consulta', 'Nueva consulta'], ['pareja', 'Test de pareja'], ['justificante', 'Justificantes y bajas']]],
  ['Agentes federales', [['psicotecnico', 'Psicotécnico FBI'], ['reincorporacion', 'Vuelta al servicio'], ['banco', 'Banco de preguntas']]],
  ['Gestión', [['pacientes', 'Pacientes'], ['agenda', 'Agenda'], ['solicitudes', 'Solicitudes']]],
  ['Gabinete', [['equipo', 'Equipo'], ['rangos', 'Rangos'], ['anuncios', 'Anuncios'], ['ficha', 'Ajustes'], ['portada', 'Ver portada pública']]]
];
// Lo que ve un paciente, con el mismo menú
const MENU_PUBLICO = [
  ['Servicios', SERVICIOS.map((g, i) => ['servicios-' + i, g[0]])],
  ['Citas', [['cita', 'Pedir cita']]],
  ['Equipo', [['entrar', 'Acceso del equipo']]]
];
const cerrarMenu = () => { $('#menu').classList.remove('on'); $('#bmenu').setAttribute('aria-expanded', 'false'); };
function montarMenu() {
  $('#menu').innerHTML = '<a href="#inicio">Inicio</a>' + (visita() ? MENU_PUBLICO.map(([n, l], i) => [n, l, 'p' + i]) : MENU.map(([n, l], i) => [n, l.filter(x => permitida(x[0])), i])).filter(g => g[1].length).map(([n, l, i]) => `<details data-m="${i}" ${db.menu[i] === false ? '' : 'open'}><summary>${n}</summary>${l.map(([v, t]) => `<a href="#${v}">${t}${v === 'solicitudes' && db.solicitudes.length ? `<span class="num">${db.solicitudes.length}</span>` : ''}</a>`).join('')}</details>`).join('') + (yo() ? '<button type="button" class="s" id="salir2">Salir de la cuenta</button>' : '');
  if ($('#salir2')) $('#salir2').onclick = () => { cerrarMenu(); salir(); };
  $$('#menu summary').forEach(s => s.onclick = () => { const d = s.parentElement; db.menu[d.dataset.m] = !d.open; guardar(); });
  $$('#menu a').forEach(a => a.addEventListener('click', () => { cerrarMenu(); if (a.getAttribute('href') === location.hash && $('.pub')) pintar(); }));
  $('#bmenu').onclick = () => $('#bmenu').setAttribute('aria-expanded', $('#menu').classList.toggle('on'));
}
let previa;
function pintar() {
  const v = vista(), R = { inicio: verInicio, pacientes: verPacientes, agenda: verAgenda, ficha: verFicha, banco: verBanco, anuncios: verAnuncios, equipo: verEquipo, rangos: verRangos, solicitudes: verSolicitudes, portada: verPortada, examen: verExamen, test: verTest };
  const publica = /^(portada|servicios(-\d)?|cita(-\d+)?)$/.test(v); if (v === 'entrar' && yo()) { history.replaceState(null, '', '#inicio'); return pintar(); }
  const act = visita() ? publica || v === 'inicio' ? v.replace(/^cita-.*/, 'cita') : 'entrar' : publica ? 'portada' : v === 'examen' ? 'psicotecnico' : v === 'test' ? 'pareja' : v.startsWith('doc-') ? 'pacientes' : v;
  $$('#menu a').forEach(a => { if (a.getAttribute('href') === '#' + act) { a.setAttribute('aria-current', 'page'); const d = a.closest('details'); if (d && v !== previa) d.open = true; } else a.removeAttribute('aria-current'); });
  previa = v; document.body.classList.toggle('dentro', !(publica || v === 'inicio' || (visita() && act === 'entrar')));
  if (/^dia-\d{4}-\d\d-\d\d$/.test(v) && puede('agenda')) { if (!moviendo) elegirDia(v.slice(4)); history.replaceState(null, '', '#agenda'); return pintar(); }
  if (publica || (v === 'inicio' && !yo())) {
    // Si ya está a la vista, solo se desplaza: así no se pierde lo escrito en el formulario
    const n = v.match(/^cita-(\d+)$/)?.[1]; if (!$('.pub')) verPortada(); else if (n && $('#c-servicio')) $('#c-servicio').value = listaServicios[n] || listaServicios[0];
    const d = v.startsWith('cita') ? 'cita' : v; $('#s-' + d)?.scrollIntoView(); return; }
  if ((nube || db.equipo.length) && !yo()) return verEntrar();
  if (!permitida(v)) return sinPermiso();
  if (v.startsWith('doc-')) verDoc(v.slice(4)); else if (TIPOS[v]) verFormulario(v); else (R[v] || verInicio)();
}
addEventListener('hashchange', () => { if (Date.now() - ta > 600) $('#toast').hidden = true; scrollTo(0, 0); pintar(); });
$('#logo').innerHTML = `<img src="${EMBLEMA}" alt="">`; if (db.yo && !db.sesion && !nube) atiende(''); // sesiones de cuando no había contraseña
marca(); montarMenu(); pintar();
// Con base de datos: recupera la sesión de Discord y carga lo que permita el rango
if (nube) (async () => {
  if (nube.fallo) motivo = 'Discord no ha completado la entrada. Inténtalo otra vez.';
  nube.empresa().then(n => { if (n && !enVivo) { db.ficha.clinica = n; marca(); if ($('.hero h1') && !yo()) $('.hero h1').textContent = n; } }).catch(() => {});
  const antes = vista();
  try {
    const q = await nube.quien(); if (!q) { if (motivo && vista() === 'entrar') pintar(); return; }
    if (!q.id) { motivo = `Tu cuenta de Discord no está autorizada. Pide a Jefatura que añada este ID: ${q.discord}`; await nube.salir(); ir('entrar'); return; }
    await nube.carga(db); await nube.reserva(); atiende(q.id); enVivo = true;
    nube.vigila(db, () => { if (!db.equipo.some(m => m.id === db.yo)) return salir(); for (const k of ['nombre', 'cargo', 'colegiado', 'firma']) db.ficha[k] = yo()[k] || ''; marca(); montarMenu(); const e = document.activeElement; if (!e?.closest?.('#app form, #lista') && e?.id !== 'bus' && !TIPOS[vista()] && !['test', 'examen'].includes(vista())) pintar(); });
    if (antes === 'entrar') ir('inicio'); else pintar();
  } catch (e) { console.warn(e); motivo = 'No se ha podido conectar con la base de datos. Recarga la página.'; ir('entrar'); }
})();
}
