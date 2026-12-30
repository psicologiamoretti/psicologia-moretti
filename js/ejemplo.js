// Solo para el previo: pacientes, documentos y citas inventados la primera vez que se abre.
{
  const K = 'gabinete.v1'; let hay = true; try { hay = !!localStorage.getItem(K); } catch {}
  if (!hay) {
    const f = (dias, h) => { const d = new Date(); d.setDate(d.getDate() + dias); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${h}`; };
    const ficha = { clinica: 'Psicología Valentina Moretti', nombre: 'Valentina Moretti', cargo: 'Jefa y psicóloga', colegiado: '', firma: '' }, a = new Date().getFullYear();
    // Dos preguntas por competencia, casi todas con la mejor respuesta
    const cuenta = {}, q = PREGUNTAS.filter(p => (cuenta[p[0]] = (cuenta[p[0]] || 0) + 1) <= 2).map((p, i) => ({ c: p[0], t: p[1], o: [0, 1, 2, 3].map(j => ({ t: p[2 + j], p: 3 - j })), r: [0, 1, 0, 0, 0, 1, 0, 2, 1, 0, 0, 0, 0, 1, 0, 0][i] }));
    const comp = Object.entries(COMPETENCIAS).map(([c, n]) => { const g = q.filter(x => x.c === c); return [n, Math.round(g.reduce((s, x) => s + x.o[x.r].p, 0) / (g.length * 3) * 100)]; });
    const pct = Math.round(q.reduce((s, x) => s + x.o[x.r].p, 0) / (q.length * 3) * 100);
    const agente = { nombre: 'Daniel Ferrer', placa: 'F-217', nac: '1988-11-02' }, marta = { nombre: 'Marta Quiroga', nac: '1992-04-18' };
    const base = { ...agente, rango: 'Agente especial', proc: 'Renovación periódica', act: 'Colaboradora', disc: 'Claro y coherente', sust: 'Negativo', ries: 'No se aprecia', notas: 'Se muestra tranquilo y responde sin evasivas.', num: '10', val: '6 meses' };
    const obs = 'El agente muestra estabilidad emocional, buen criterio y conducta ajustada a las exigencias del servicio federal.';
    const docs = [
      ['psicotecnico', -1, { ...base, final: 'Apto', obs, pct, comp, ex: { d: base, q, i: 0, fin: true, dict: 'Apto', obs } }],
      ['consulta', -3, { ...marta, ocup: 'Mecánica', tel: '555-0142', tipo: 'Primera consulta', fecha: f(-3, '18:00'), motivo: 'Acude tras sufrir un atraco en su taller hace dos semanas.', relato: 'Relata miedo a quedarse sola en el local y sobresaltos con los ruidos fuertes. Colabora y se expresa con claridad.', sint: ['Insomnio', 'Ansiedad', 'Hipervigilancia'], e0: 6, e1: 7, e2: 6, e3: 3, riesgo: 'Leve', juicio: 'Reacción de estrés agudo relacionada con el atraco.', tec: ['Escucha activa', 'Respiración'], plan: 'Ejercicios de respiración dos veces al día. Volver al taller acompañada durante la primera semana.', prox: f(1, '18:30') }],
      ['justificante', -3, { ...marta, dest: 'Taller Benny\'s', tipo: 'Baja psicológica', desde: f(-3, '').slice(0, 10), hasta: f(4, '').slice(0, 10), motivo: 'La paciente presenta una reacción de estrés agudo que desaconseja su actividad laboral durante el periodo indicado.', plan: 'Reposo y continuidad del tratamiento en consulta.' }],
      ['reincorporacion', -20, { ...agente, cuerpo: 'FBI', inc: 'Tiroteo', finc: f(-22, '').slice(0, 10), relato: 'Intervino en un tiroteo en el puerto. Usó su arma y un sospechoso resultó herido. Refiere sueño ligero y repasa la escena a menudo.', sint: ['Insomnio', 'Recuerdos intrusivos', 'Culpa'], e0: 4, e1: 5, e2: 6, e3: 3, dict: 'Según la propuesta', final: 'Servicio limitado, sin arma', plan: 'Tareas de oficina durante una semana y dos sesiones de seguimiento.' }]
    ].map(([tipo, d, x], i) => ({ id: 'ej' + i, tipo, creado: f(d, '19:00'), ref: `${a}-000${4 - i}`, d: x, ficha }));
    const citas = [['Marta Quiroga', 'Consulta', 1, '18:30', 'Segunda sesión'], ['Lucía Navarro', 'Psicotécnico FBI', 2, '20:00', 'Ingreso'], ['Daniel Ferrer', 'Vuelta al servicio', 5, '19:00', ''], ['Marta Quiroga', 'Consulta', -3, '18:00', 'Primera sesión', 1], ['Daniel Ferrer', 'Psicotécnico FBI', -1, '19:00', 'Renovación', 1]].map(([nombre, tipo, d, h, nota, hecha], i) => ({ id: 'cej' + i, nombre, tipo, cuando: f(d, h), nota, hecha: !!hecha }));
    try { localStorage.setItem(K, JSON.stringify({ ficha, docs, citas, n: 4, abierto: true })); } catch {}
  }
}
// Quien ya abrió la web tenía guardado un nombre anterior de la empresa: se cambia por el actual.
try {
  const g = localStorage.getItem('gabinete.v1'), n = g?.replace(/"clinica":"(Gabinete Mirror Park|Psicología Valentina)"/g, '"clinica":"Psicología Valentina Moretti"');
  if (n && n !== g) localStorage.setItem('gabinete.v1', n);
} catch {}
// Equipo de Psicología Valentina Moretti. Sustituye al inventado de los primeros previos.
try {
  const d = JSON.parse(localStorage.getItem('gabinete.v1'));
  if (d && !d.equipo?.some(m => m.id === 'valentina')) {
    const base = { colegiado: '', firma: '' }, jefa = 'Valentina Moretti';
    d.equipo = [
      { id: 'valentina', nombre: jefa, cargo: 'Jefa y psicóloga', rango: 'jefatura', foto: 'valentina', ...base },
      { id: 'david', nombre: 'David Palmilla', cargo: 'Subjefe y seguridad', rango: 'subjefatura', foto: 'david', ...base },
      { id: 'alessia', nombre: 'Alessia De Angelis', cargo: 'Recepcionista', rango: 'recepcion', foto: 'alessia', ...base },
      ...(d.equipo || []).filter(m => !/^eq[0-4]$/.test(m.id)).map(m => ({ rango: 'recepcion', ...m }))
    ];
    const viejos = ['Dra. Elena Soto', 'Dr. Hugo Marín', 'Dra. Nora Vidal', 'Iván Reyes', 'Clara Ponce'];
    for (const x of d.docs) if (!x.ficha.nombre || viejos.includes(x.ficha.nombre)) x.ficha = { ...x.ficha, nombre: jefa, cargo: 'Jefa y psicóloga', ...base };
    for (const c of d.citas) if (!c.prof || viejos.includes(c.prof)) c.prof = jefa;
    // Se empieza en la pantalla de entrada para poder probar cada cuenta
    d.yo = ''; d.ficha = { clinica: d.ficha.clinica, nombre: '', cargo: '', colegiado: '', firma: '' };
    localStorage.setItem('gabinete.v1', JSON.stringify(d));
  }
} catch {}
// Ejemplos para los avisos de la portada: un certificado a punto de caducar y una cita sin cerrar.
try {
  const d = JSON.parse(localStorage.getItem('gabinete.v1')), base = d?.docs.find(x => x.id === 'ej0');
  if (d && !d.avisos) {
    d.avisos = 1;
    const f = (meses, dias) => { const x = new Date(), z = n => String(n).padStart(2, '0'); x.setDate(x.getDate() + dias); const dia = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + meses); x.setDate(Math.min(dia, 28)); return `${x.getFullYear()}-${z(x.getMonth() + 1)}-${z(x.getDate())}T19:00`; };
    if (base) {
      const c = structuredClone(base), quien = { nombre: 'Sara Linares', placa: 'F-304', nac: '1991-06-14' }, creado = f(-6, 9);
      Object.assign(c.d, quien); Object.assign(c.d.ex.d, quien); d.docs.push({ ...c, id: 'ejcad', creado, ref: `${creado.slice(0, 4)}-0000` });
    }
    d.citas.push({ id: 'cejsin', nombre: 'Óscar Peña', tipo: 'Consulta', cuando: f(0, -2), nota: 'Primera sesión', prof: 'Valentina Moretti', hecha: false });
    localStorage.setItem('gabinete.v1', JSON.stringify(d));
  }
} catch {}
// Agenda de ejemplo completa, para que el inicio se vea con movimiento. Se rehace cada día mientras nadie la toque;
// en cuanto se añade, cambia o borra una cita o una solicitud, no se vuelve a tocar.
try {
  const d = JSON.parse(localStorage.getItem('gabinete.v1')), z = n => String(n).padStart(2, '0'), h = new Date(), hoy = `${h.getFullYear()}-${z(h.getMonth() + 1)}-${z(h.getDate())}`, foto = x => JSON.stringify([x.citas, x.solicitudes || []]);
  const intacta = d?.demo ? d.demo.foto === foto(d) : d && d.citas.length === 6 && d.citas.every(c => /^cej/.test(c.id)) && !d.solicitudes?.length;
  if (intacta && d.demo?.dia !== hoy) {
    const f = (dias, t) => { const x = new Date(h.getFullYear(), h.getMonth(), h.getDate() + dias); return `${x.getFullYear()}-${z(x.getMonth() + 1)}-${z(x.getDate())}T${t}`; };
    const C = 'Consulta', P = 'Test de pareja', F = 'Psicotécnico FBI', V = 'Vuelta al servicio';
    const pasadas = [[-58, 'Marta Quiroga', C], [-55, 'Iván Rojas', C], [-51, 'Nora Beltrán', F], [-48, 'Iván Rojas', C], [-44, 'Óscar Peña', C], [-41, 'Lucía Navarro', C], [-40, 'Hugo Cano', F], [-37, 'Nora Beltrán', C], [-34, 'Iván Rojas', C], [-33, 'Elisa y Tomás', P], [-30, 'Óscar Peña', C], [-27, 'Hugo Cano', V], [-26, 'Marta Quiroga', C], [-23, 'Iván Rojas', C], [-21, 'Carla Mena', F], [-20, 'Daniel Ferrer', V], [-19, 'Elisa y Tomás', P], [-16, 'Marta Quiroga', C], [-14, 'Carla Mena', C], [-13, 'Iván Rojas', C], [-12, 'Lucía Navarro', C], [-9, 'Óscar Peña', C], [-7, 'Elisa y Tomás', P], [-6, 'Sara Linares', F], [-5, 'Iván Rojas', C], [-3, 'Marta Quiroga', C], [-2, 'Carla Mena', C], [-1, 'Daniel Ferrer', F]];
    const nuevas = [[0, 'Iván Rojas', C, '11:00', 'Seguimiento', 1], [0, 'Elisa y Tomás', P, '18:00', 'Repetir el test'], [0, 'Hugo Cano', F, '23:30', 'Renovación'], [1, 'Marta Quiroga', C, '18:30', 'Segunda sesión'], [1, 'Carla Mena', C, '20:00', ''], [2, 'Lucía Navarro', F, '20:00', 'Ingreso'], [4, 'Óscar Peña', C, '17:30', ''], [5, 'Daniel Ferrer', V, '19:00', ''], [5, 'Nora Beltrán', C, '20:30', ''], [8, 'Iván Rojas', C, '18:00', ''], [10, 'Marta Quiroga', C, '18:30', ''], [12, 'Carla Mena', C, '19:00', ''], [16, 'Elisa y Tomás', P, '18:00', '']];
    d.citas = [...pasadas.map(([n, nombre, tipo]) => ({ nombre, tipo, cuando: f(n, '18:00'), nota: '', hecha: true })), ...nuevas.map(([n, nombre, tipo, t, nota, x]) => ({ nombre, tipo, cuando: f(n, t), nota, hecha: !!x }))].map((c, i) => ({ id: 'cej' + i, prof: 'Valentina Moretti', ...c }));
    d.solicitudes = [['Raúl Vega', '555-0117', 'Ansiedad y estrés', 3, 'Tarde'], ['Irene Solís', '555-0163', 'Duelo', 4, 'Mañana']].map(([nombre, tel, servicio, n, franja], i) => ({ id: 'sej' + i, creada: f(0, '09:00'), nombre, tel, servicio, discord: '', dia: f(n, '').slice(0, 10), franja, motivo: '' }));
    d.demo = { dia: hoy, foto: foto(d) }; localStorage.setItem('gabinete.v1', JSON.stringify(d));
  }
} catch {}
