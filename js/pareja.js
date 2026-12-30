// Test de terapia de pareja: 20 preguntas, cuatro por área. Lo responde cada miembro por separado.
// Formato: área, pregunta y cuatro respuestas ordenadas de 3 puntos (mejor) a 0 (peor).
// Un 1 al final marca las preguntas de seguridad: si alguien elige la de 0 puntos, sale un aviso privado.
// Es un cuestionario escrito para rol, no una prueba clínica validada.
const AREAS_PAREJA = {
  com: ['Comunicación', 'Reservar un rato fijo cada semana para hablar sin móviles ni interrupciones.'],
  cof: ['Confianza', 'Acordar qué necesita cada uno para sentirse tranquilo y cumplirlo.'],
  afe: ['Afecto', 'Recuperar los gestos de cariño diarios y un plan a solas cada semana.'],
  res: ['Conflictos y respeto', 'Pactar una pausa cuando suba el tono y retomar la conversación en calma.'],
  pro: ['Proyecto en común', 'Escribir juntos los planes, los gastos y el reparto de tareas.']
};
const PREGUNTAS_PAREJA = [
['com','Cuando algo te molesta de tu pareja, ¿qué haces?','Se lo digo con calma en un buen momento','Se lo digo, aunque suelo tardar','Espero a que se dé cuenta','Me lo callo hasta que estallo'],
['cof','Tu pareja sale una noche sin ti. ¿Cómo lo llevas?','Tranquilo, me alegra que disfrute','Bien, aunque me gusta que me escriba','Me cuesta y le pregunto varias veces','Lo paso mal o intento que no vaya'],
['afe','¿Con qué frecuencia os dais muestras de cariño?','Todos los días','Varias veces por semana','De vez en cuando','Casi nunca'],
['res','¿Cómo suelen acabar vuestras discusiones?','Llegamos a un acuerdo','Uno cede y lo dejamos estar','Sin resolver y con varios días de silencio','Con insultos, amenazas o empujones',1],
['pro','¿Tenéis planes de futuro en común?','Sí, y los hablamos a menudo','Algunos, sin concretar','Cada uno tiene los suyos','No me veo con mi pareja en el futuro'],
['com','Cuando tu pareja te cuenta un problema, ¿qué haces?','Escucho y le pregunto qué necesita','Escucho y enseguida le doy soluciones','Escucho a medias','Cambio de tema o le quito importancia'],
['cof','¿Le cuentas a tu pareja las cosas importantes?','Sí, es la primera persona en saberlas','Casi siempre','Solo si me pregunta','No, prefiero ocultárselas'],
['afe','¿Cuánto tiempo de calidad pasáis a solas?','El que necesitamos','Menos del que me gustaría','Muy poco','Ninguno, lo evitamos'],
['res','¿Te sientes libre para decirle que no a tu pareja?','Sí, siempre lo respeta','Casi siempre','Pocas veces, acabo cediendo','No, me da miedo su reacción',1],
['pro','¿Cómo os organizáis con el dinero?','Lo decidimos juntos y con claridad','Nos apañamos, con algún roce','Cada uno gasta sin contar con el otro','Es un motivo constante de pelea'],
['com','¿Sientes que tu pareja te entiende?','Sí, casi siempre','A menudo','Pocas veces','Nunca'],
['cof','¿Miras el móvil o las cosas de tu pareja sin permiso?','No, nunca','Lo he hecho alguna vez','Lo hago cuando sospecho algo','Lo hago con frecuencia'],
['afe','¿Te sientes valorado por tu pareja?','Sí, me lo demuestra a menudo','Sí, aunque lo dice poco','Solo cuando le conviene','No, me siento invisible'],
['res','Cuando te equivocas, ¿pides perdón?','Sí, e intento repararlo','Sí, aunque me cuesta','Solo para acabar la discusión','No, casi siempre tiene la culpa el otro'],
['pro','¿Cómo repartís las tareas y responsabilidades?','De forma justa para los dos','Con algún desequilibrio que hablamos','Casi todo recae en uno','No hay reparto y nadie quiere hablarlo'],
['com','¿Habláis de cómo está la relación?','Sí, con naturalidad','Cuando hay algún problema','Solo si uno insiste','Nunca, acaba en pelea'],
['cof','Si tu pareja te promete algo, ¿confías en que lo cumpla?','Sí, siempre cumple','Casi siempre','Me cuesta creerlo','No, me ha fallado demasiadas veces'],
['afe','¿Cómo llevas la cercanía con tu pareja?','Me hace sentir bien y a gusto','Bien, aunque ha bajado','La noto forzada','La rechazo o me rechaza'],
['res','Durante una discusión, ¿cómo le hablas?','Con respeto, aunque esté enfadado','Subo la voz y luego me disculpo','Saco cosas del pasado para herir','Con desprecio o insultos'],
['pro','¿Tienes ganas de trabajar en la relación?','Sí, todas','Sí, si los dos ponemos de nuestra parte','Tengo dudas','No, vengo por compromiso']
];
