// Banco de preguntas del psicotécnico.
// Formato: competencia, pregunta y cuatro respuestas ordenadas de 3 puntos (correcta) a 0 (incompatible).
// Para añadir una pregunta, copia una línea y cambia el texto. El examen baraja preguntas y respuestas.
const COMPETENCIAS = {
  emo: 'Control emocional', jui: 'Juicio y decisión', int: 'Integridad', fue: 'Uso de la fuerza',
  equ: 'Trabajo en equipo', con: 'Confidencialidad', est: 'Tolerancia al estrés', civ: 'Trato con civiles'
};
const PREGUNTAS = [
['emo','Un detenido insulta a tu familia durante todo el traslado. ¿Qué haces?','Sigo el traslado sin entrar al trapo y lo anoto en el informe','Le pido una vez que se calle y sigo conduciendo','Le respondo con otro insulto para que pare','Paro el coche en un descampado para darle una lección'],
['emo','Tu superior te corrige con dureza delante de todo el equipo. ¿Cómo reaccionas?','Escucho, corrijo el error y le pido hablar en privado después','Me callo y no vuelvo a mencionarlo','Le discuto allí mismo hasta que me dé la razón','Abandono el operativo y me marcho'],
['emo','Notas que llevas días saltando por cualquier cosa. ¿Qué haces?','Lo hablo con el gabinete o con mi supervisor antes de que afecte al servicio','Intento descansar más y espero a que se pase','Evito a los compañeros para no discutir','Nada, el mal genio impone respeto'],
['emo','El sospechoso que hirió a tu compañero acaba de rendirse. Estás solo con él. ¿Qué haces?','Lo esposo, le leo sus derechos y pido que otro agente lo custodie','Lo esposo y lo traslado yo sin hablarle','Le aprieto las esposas más de la cuenta','Aprovecho que no hay testigos'],
['emo','Se cancela un caso en el que llevabas meses trabajando. ¿Cómo lo llevas?','Me frustra, lo hablo y dejo el expediente ordenado por si se reabre','Me lo guardo y paso al siguiente caso','Trabajo a desgana unas semanas','Sigo investigando por mi cuenta sin autorización'],

['jui','Llegas primero a un aviso de rehenes. ¿Cuál es tu prioridad?','Asegurar el perímetro, informar y esperar a negociación','Hablar con el secuestrador mientras llega apoyo','Buscar una ventana para disparar','Entrar solo antes de que llegue nadie'],
['jui','Una fuente anónima te da una dirección donde supuestamente hay armas. ¿Qué haces?','Contrasto la información y pido autorización si se sostiene','Vigilo la casa unas horas y luego informo','Llamo a la puerta para ver cómo reaccionan','Echo la puerta abajo antes de que las muevan'],
['jui','Dos órdenes de tus superiores se contradicen. ¿Qué haces?','Lo comunico por radio y pido que aclaren cuál prevalece','Cumplo la del superior de más rango y lo anoto','Cumplo la que me parece más cómoda','Ignoro las dos y actúo por mi cuenta'],
['jui','En una persecución entráis en una zona llena de peatones. ¿Qué haces?','Reduzco, aviso de la posición y dejo el seguimiento al apoyo aéreo','Mantengo la distancia con las sirenas puestas','Acelero para acabar cuanto antes','Embisto el coche allí mismo'],
['jui','Descubres que una prueba apunta a otra persona distinta de tu sospechoso. ¿Qué haces?','La incorporo al expediente y reviso la hipótesis','Pido una segunda opinión antes de registrarla','La dejo para el final, ya casi está cerrado','La descarto para no estropear el caso'],

['int','Un compañero se queda parte del dinero incautado y te ofrece la mitad. ¿Qué haces?','Lo rechazo y lo comunico a asuntos internos','Lo rechazo y le obligo a devolverlo, sin informar','Lo rechazo y hago como que no he visto nada','Acepto, nadie lo va a echar en falta'],
['int','Un amigo de la infancia aparece en tu investigación. ¿Qué haces?','Informo del vínculo y pido que me aparten del caso','Informo, pero pido seguir en el caso','Sigo sin decir nada e intento ser imparcial','Le aviso para que desaparezca unos días'],
['int','Cometes un error que obliga a soltar a un detenido. ¿Qué pones en el informe?','Lo que pasó, incluido mi error','Lo que pasó, de forma poco concreta','Que fue un fallo del equipo','Que el detenido se escapó'],
['int','El dueño de un local te invita siempre y un día te pide un favor. ¿Qué haces?','Lo rechazo, dejo de aceptar invitaciones e informo','Lo rechazo y sigo yendo como cliente','Le hago el favor si es algo pequeño','Le hago el favor y le pongo precio'],
['int','Te piden firmar un registro en el que no estuviste. ¿Qué haces?','No lo firmo y aviso a mi supervisor','No lo firmo y busco a quien sí estuvo','Lo firmo si me fío de quien me lo pide','Lo firmo siempre, son trámites'],

['fue','Un sospechoso desarmado se niega a tumbarse. ¿Qué haces?','Repito la orden, mantengo distancia y espero apoyo para reducirlo','Uso una técnica de control sin golpear','Uso el táser sin avisar','Le disparo a una pierna'],
['fue','¿Cuándo está justificado usar el arma de fuego?','Ante una amenaza grave e inmediata para la vida, sin otra opción','Cuando el sospechoso saca un arma, aunque no apunte','Cuando el sospechoso huye en coche','Cuando no obedece a la segunda orden'],
['fue','El sospechoso tira el arma y levanta las manos. ¿Qué haces?','Dejo de apuntar al cuerpo, lo aseguro y retiro el arma','Sigo apuntando mientras otro lo esposa','Lo derribo por si acaso','Disparo, podría llevar otra'],
['fue','Ves a un compañero golpear a un detenido ya esposado. ¿Qué haces?','Lo aparto, atiendo al detenido e informo','Lo aparto y hablo con él después','Miro hacia otro lado','Me uno a él'],
['fue','Has tenido que disparar y el sospechoso está herido. ¿Qué haces?','Aseguro la zona, pido asistencia médica y presto auxilio','Pido asistencia médica y espero apartado','Informo primero y luego me ocupo del herido','Lo dejo, él se lo ha buscado'],

['equ','Un compañero nuevo está ralentizando el operativo. ¿Qué haces?','Le explico su función y lo pongo con alguien con experiencia','Hago yo su parte y se lo comento al final','Le meto prisa delante de todos','Pido que lo echen'],
['equ','No estás de acuerdo con el plan de entrada. ¿Qué haces?','Expongo mi objeción antes de salir y cumplo lo que se decida','Cumplo el plan y lo comento después','Me quejo durante la entrada','Entro por donde yo creo mejor'],
['equ','Un compañero lleva días bebiendo antes del turno. ¿Qué haces?','Hablo con él, no le dejo salir así y lo comunico','Hablo con él y le doy un aviso','Pido otro compañero sin decir por qué','Le cubro, para eso está el equipo'],
['equ','El LSPD llega antes a una escena de tu jurisdicción. ¿Qué haces?','Me coordino con el mando presente y acordamos el traspaso','Espero a que terminen y pido el informe','Les ordeno que se vayan','Retiro sus pruebas sin avisar'],
['equ','El éxito de una operación se te atribuye solo a ti. ¿Qué haces?','Aclaro quién participó y pido que conste','Lo agradezco y nombro al equipo de pasada','Lo acepto sin decir nada','Exijo un ascenso'],

['con','Un familiar te pregunta en qué caso trabajas. ¿Qué respondes?','Que no puedo hablar de ello','Que es un caso delicado, sin más detalles','Le cuento lo general sin decir nombres','Se lo cuento todo, es de confianza'],
['con','Un periodista te ofrece publicidad favorable a cambio de información. ¿Qué haces?','Lo remito al portavoz e informo del contacto','Lo rechazo sin más','Le doy un dato sin importancia','Le paso el expediente'],
['con','Encuentras un informe confidencial olvidado en una cafetería. ¿Qué haces?','Lo custodio sin difundirlo y comunico la pérdida','Lo devuelvo discretamente a quien lo perdió','Lo leo para saber de qué va','Le hago una foto y la comparto'],
['con','Estás infiltrado y un conocido te saluda por tu nombre real. ¿Qué haces?','Mantengo la tapadera, salgo de la situación e informo','Finjo que se equivoca de persona','Le pido en voz alta que se calle','Le explico allí mismo que estoy infiltrado'],
['con','Un compañero sin acceso a tu caso te pide los nombres de los testigos. ¿Qué haces?','No se los doy y le indico cómo pedirlos oficialmente','No se los doy, sin explicación','Le doy solo uno','Se los paso por mensaje'],

['est','Llevas doce horas de servicio y entra otro aviso grave. ¿Qué haces?','Informo de mi estado y asumo una función acorde','Acudo y pido relevo en cuanto se pueda','Acudo sin decir que estoy agotado','Apago la radio'],
['est','Tras un tiroteo te cuesta dormir. ¿Qué haces?','Pido evaluación psicológica antes de volver a la calle','Lo comento con un compañero de confianza','No digo nada para que no me aparten','Tomo lo que sea para aguantar'],
['est','En plena intervención se cae la radio y pierdes el contacto. ¿Qué haces?','Voy al punto de reunión acordado y busco otra forma de contactar','Me quedo a cubierto y espero','Sigo avanzando solo','Disparo al aire para que me localicen'],
['est','Te amenazan de muerte por tu trabajo. ¿Qué haces?','Lo denuncio, sigo el protocolo de protección y pido apoyo','Lo comunico a mi supervisor y sigo igual','Lo oculto para no preocupar a nadie','Voy a buscar a quien me ha amenazado'],
['est','No has podido salvar a una víctima. ¿Cómo lo afrontas?','Participo en la reunión posterior y pido ayuda si la necesito','Me tomo un tiempo a solas y vuelvo','Me vuelco en el trabajo para no pensar','No me afecta, son cosas que pasan'],

['civ','Un testigo muy nervioso no consigue explicarse. ¿Qué haces?','Lo llevo a un sitio tranquilo y le dejo hablar a su ritmo','Le hago preguntas cortas para ayudarle','Le digo que se dé prisa','Lo amenazo con detenerlo si no habla'],
['civ','Un ciudadano te graba durante una detención. ¿Qué haces?','Le dejo grabar mientras no interfiera y sigo trabajando','Le pido que se aleje un poco','Le tapo la cámara','Le quito el teléfono'],
['civ','Tienes que comunicar un fallecimiento a la familia. ¿Cómo lo haces?','En persona, con palabras claras y ofreciendo acompañamiento','En persona, de forma breve','Por teléfono, para acabar antes','Dejo que se enteren por las noticias'],
['civ','Paras a un conductor que resulta ser inocente. ¿Qué haces?','Le explico el motivo, me disculpo y le dejo seguir','Le dejo seguir con un breve lo siento','Le dejo seguir sin explicaciones','Le busco cualquier multa para justificarlo'],
['civ','Una víctima no quiere denunciar por miedo. ¿Qué haces?','Le explico las opciones y la protección disponible, sin presionar','Le dejo mi contacto por si cambia de idea','Le insisto hasta que denuncie','Le digo que entonces no me haga perder el tiempo']
];
