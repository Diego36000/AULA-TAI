export const blocks = [
  { id: "1", numeral: "I", title: "Organización del Estado y Administración electrónica", range: "Temas 1–9" },
  { id: "2", numeral: "II", title: "Tecnología básica", range: "Temas 10–15" },
  { id: "3", numeral: "III", title: "Desarrollo de sistemas", range: "Temas 16–24" },
  { id: "4", numeral: "IV", title: "Sistemas y comunicaciones", range: "Temas 25–34" }
];

export const topicGroups = [
  {
    id: "constitucion-espanola",
    blockId: "1",
    topicIds: ["1", "2", "3"],
    title: "Constitución Española",
    description: "Constitución, Cortes Generales, Tribunal Constitucional, Defensor del Pueblo y Gobierno."
  }
];

const quiz = (field, category, label, description) => ({
  field,
  category,
  label,
  description
});

const topicsByBlock = {
  "1": [
    ["Constitución Española", "Derechos, deberes y organización constitucional.", [quiz("constitution", "all", "Constitución Española", "Banco completo de preguntas")]],
    ["Cortes Generales, Tribunal Constitucional y Defensor del Pueblo", "Organización y atribuciones.", [quiz("tai2026", "i2", "Practicar el tema", "Preguntas del banco TAI 2026")]],
    ["Gobierno", "Composición, funciones y relaciones con las Cortes.", [quiz("tai2026", "i3", "Practicar el tema", "Preguntas del banco TAI 2026")]],
    ["Empleo público, transparencia y Agenda 2030", "TREBEP, transparencia y Objetivos de Desarrollo Sostenible.", [
      quiz("tai2026", "i4", "Tema 4 · preguntas mixtas", "Transparencia y Agenda 2030"),
      quiz("trebep", "all", "TREBEP", "Estatuto Básico del Empleado Público"),
      quiz("transparencia19", "all", "Ley 19/2013", "Transparencia y acceso a la información"),
      quiz("agenda2030", "all", "Agenda 2030", "Objetivos de Desarrollo Sostenible")
    ]],
    ["Igualdad, violencia de género, LGTBI, discapacidad y dependencia", "Políticas de igualdad y régimen jurídico.", [
      quiz("tai2026", "i5", "Tema 5 · preguntas mixtas", "Preguntas del banco TAI 2026"),
      quiz("igualdad3", "all", "Ley Orgánica 3/2007", "Igualdad efectiva de mujeres y hombres"),
      quiz("violencia1", "all", "Ley Orgánica 1/2004", "Medidas de protección integral contra la violencia de género"),
      quiz("igualdad15", "all", "Ley 15/2022", "Igualdad de trato y no discriminación"),
      quiz("igualdad4", "all", "Ley 4/2023", "Igualdad real y efectiva de las personas trans y LGTBI")
    ]],
    ["Sociedad de la información y firma electrónica", "DNI electrónico, certificados y servicios digitales.", [quiz("tai2026", "i6", "Practicar el tema", "Preguntas del banco TAI 2026")]],
    ["Protección de datos e inteligencia artificial", "Derechos digitales y Reglamento europeo de IA.", [quiz("tai2026", "i7", "Practicar el tema", "Preguntas del banco TAI 2026")]],
    ["Procedimiento administrativo electrónico", "Registros, notificaciones, ENS, ENI y guías CCN-STIC.", [quiz("tai2026", "i8", "Practicar el tema", "Preguntas del banco TAI 2026")]],
    ["Instrumentos de administración electrónica", "Sedes, identificación, canales y servicios comunes.", [quiz("tai2026", "i9", "Practicar el tema", "Preguntas del banco TAI 2026")]]
  ],
  "2": [
    ["Informática básica y arquitectura", "Representación de la información, componentes y equipos.", "ii1"],
    ["Periféricos", "Conectividad, impresión, almacenamiento y videoconferencia.", "ii2"],
    ["Estructuras de datos y algoritmos", "Ficheros, estructuras y formatos de información.", "ii3"],
    ["Sistemas operativos", "Windows, Unix/Linux y sistemas móviles.", "ii4"],
    ["Sistemas gestores de bases de datos", "Sistemas relacionales, orientados a objetos y NoSQL.", "ii5"],
    ["Inteligencia artificial e inteligencia de negocio", "Riesgos, cuadros de mando, OLTP y OLAP.", "ii6"]
  ],
  "3": [
    ["Modelado y diseño de datos", "Modelo relacional y normalización.", "iii1"],
    ["Lenguajes de programación", "Tipos, estructuras de control, funciones y datos.", "iii2"],
    ["SQL", "Consultas, procedimientos almacenados y disparadores.", "iii3"],
    ["Orientación a objetos y UML", "Clases, herencia, polimorfismo y patrones.", "iii4"],
    ["Java EE/Jakarta EE y .NET", "Componentes, persistencia y desarrollo de interfaces.", "iii5"],
    ["Arquitecturas y servicios web", "Cliente/servidor, multicapas y protocolos.", "iii6"],
    ["Aplicaciones web", "Front-end, servidor, HTML, XML y scripting.", "iii7"],
    ["Accesibilidad, diseño universal y seguridad", "Usabilidad y seguridad en el desarrollo.", "iii8"],
    ["Repositorios, metodologías y pruebas", "Ágil, integración continua y control de versiones.", "iii9"]
  ],
  "4": [
    ["Administración de sistemas operativos", "Actualización, mantenimiento y reparación.", "iv1"],
    ["Bases de datos, backup y virtualización", "Almacenamiento, copias de seguridad y recuperación.", "iv2"],
    ["Correo, contenedores y cloud", "Microservicios, IaaS, PaaS y SaaS.", "iv3"],
    ["Administración de redes locales", "Usuarios, dispositivos y monitorización.", "iv4"],
    ["Seguridad de los sistemas de información", "Criptografía, CPD e incidencias.", "iv5"],
    ["Comunicaciones", "Transmisión, equipos y redes inalámbricas.", "iv6"],
    ["Modelos TCP/IP y OSI", "Capas y protocolos.", "iv7"],
    ["Internet y servicios principales", "DNS, HTTP, HTTPS y TLS.", "iv8"],
    ["Seguridad en redes", "Perímetro, acceso remoto y VPN.", "iv9"],
    ["Redes locales", "Topologías, acceso y dispositivos.", "iv10"]
  ]
};

export const topics = Object.entries(topicsByBlock).flatMap(([blockId, entries], blockIndex) => {
  const firstTopic = blockIndex === 0 ? 1 : [10, 16, 25][blockIndex - 1];

  return entries.map((entry, index) => {
    const topicNumber = firstTopic + index;
    const [title, description, quizSource] = entry;
    const quizzes = Array.isArray(quizSource)
      ? quizSource
      : [quiz("tai2026", quizSource, "Practicar el tema", "Preguntas del banco TAI 2026")];

    return {
      id: String(topicNumber),
      blockId,
      title,
      description,
      quizzes
    };
  });
});

export function getTopicNumber(topicId) {
  const number = Number(topicId);
  return Number.isInteger(number) && number > 0 ? number : null;
}
