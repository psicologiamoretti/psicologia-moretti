// Servicios que se ven en la portada: [grupo, [[nombre, descripción], ...]]
const SERVICIOS = [
  ['Terapia', [
    ['Terapia individual', 'Sesiones a solas para trabajar lo que te preocupa, a tu ritmo.'],
    ['Terapia de pareja', 'Para mejorar la comunicación, superar una crisis o decidir cómo seguir.'],
    ['Terapia familiar', 'Un espacio para resolver conflictos entre quienes conviven.'],
    ['Intervención en crisis', 'Atención prioritaria después de un hecho grave o un momento límite.']
  ]],
  ['Tratamientos', [
    ['Ansiedad y estrés', 'Técnicas para frenar los nervios, los ataques de pánico y la tensión diaria.'],
    ['Depresión y estado de ánimo', 'Apoyo para recuperar la energía, las rutinas y las ganas.'],
    ['Duelo', 'Acompañamiento tras perder a alguien importante.'],
    ['Trauma', 'Tratamiento tras un atraco, un accidente, un tiroteo o una agresión.'],
    ['Adicciones', 'Ayuda para dejar el alcohol, las drogas o el juego y evitar recaídas.'],
    ['Problemas de sueño', 'Para dormir mejor y dejar atrás el insomnio y las pesadillas.'],
    ['Autoestima', 'Para ganar seguridad, poner límites y tratarte mejor.']
  ]],
  ['Informes y evaluaciones', [
    ['Informe psicológico', 'Valoración por escrito para el trabajo, el juzgado o un trámite.'],
    ['Justificantes y bajas', 'Justificante de asistencia o baja por motivos psicológicos.'],
    ['Psicotécnico para agentes federales', 'Examen y entrevista para ingresar o renovar en el FBI.'],
    ['Vuelta al servicio', 'Valoración de agentes después de un incidente grave.']
  ]]
];
// Tipo de cita en la agenda. Los que no están aquí entran como Consulta
const CITA_DE = { 'Psicotécnico para agentes federales': 'Psicotécnico FBI', 'Vuelta al servicio': 'Vuelta al servicio' };
