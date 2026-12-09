/**
 * Análisis ATS de una hoja de vida con reglas fijas y transparentes: el mismo CV con las mismas
 * opciones da siempre el mismo puntaje. Cada categoría explica qué revisó, qué encontró y cómo
 * se calculó su nota.
 */

import {
  ACTION_VERBS,
  COUNTRIES,
  EDUCATION_LEVELS,
  EDUCATION_MARKERS,
  EXPERIENCE_LEVELS,
  JOB_AREAS,
  SCHEDULES,
  SECTION_HEADINGS,
  STOPWORDS,
  STRICT_PRIVACY_COUNTRIES,
  type CountryCode,
  type EducationLevel,
  type ExperienceLevel,
} from './catalog';
import type { ExtractedCV } from './extract';

export type ATSOptions = {
  country: CountryCode;
  area: string;
  jobTitle: string;
  schedule: string;
  education: EducationLevel;
  experience: ExperienceLevel;
  /** Texto de la oferta de empleo (opcional): si está, las palabras clave salen de ahí. */
  offer: string;
};

export type Check = { status: 'ok' | 'warn' | 'bad' | 'info'; text: string };

export type CategoryResult = {
  id: string;
  label: string;
  short: string;
  /** Peso en el puntaje total (suma 100 entre las categorías evaluadas). */
  weight: number;
  score: number;
  /** false si no se pudo medir (no cuenta en el total). */
  measured: boolean;
  explanation: string;
  checks: Check[];
  tips: string[];
};

export type ATSResult = {
  total: number;
  verdict: { label: string; text: string };
  categories: CategoryResult[];
  topTips: string[];
  keywords: { found: string[]; missing: string[]; source: 'oferta' | 'area' | 'ninguna' };
  stats: { words: number; pages: number; years: number | null; language: 'es' | 'en' | 'otro' };
};

/* ---------------------------- utilidades de texto ---------------------------- */

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const phraseRe = (phrase: string, flags = '') => new RegExp(`(^|[^a-z0-9])${escapeRe(phrase)}(?=$|[^a-z0-9])`, flags);

const has = (text: string, phrase: string) => phraseRe(phrase).test(text);

const countOf = (text: string, phrase: string) => (text.match(phraseRe(phrase, 'g')) ?? []).length;

/** Número con coma decimal, como se escribe en Colombia (6,7). */
export const formatYears = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 });

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

const list = (items: string[]) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;

/* ------------------------------- categorías -------------------------------- */

const readability = (cv: ExtractedCV, words: number): CategoryResult => {
  const checks: Check[] = [];
  const tips: string[] = [];
  let score = 100;

  if (words < 60) {
    checks.push({ status: 'bad', text: `El ATS solo pudo leer ${words} palabras del archivo.` });
    tips.push(
      'Tu hoja de vida parece una imagen o un escaneo: el ATS no puede leer el texto. Créala en Word o Google Docs y expórtala a PDF (no la escanees ni la guardes como foto).',
    );
    return {
      id: 'legibilidad', label: 'Legibilidad para el ATS', short: 'Legibilidad', weight: 15, score: 0, measured: true, checks, tips,
      explanation: 'Si el ATS no puede extraer el texto, no puede evaluar nada más: por eso esta es la base de todo el análisis.',
    };
  }
  checks.push({ status: 'ok', text: `Se extrajeron ${words} palabras de texto seleccionable.` });

  if (cv.columnRatio > 0.3) {
    score -= 30;
    checks.push({ status: 'bad', text: `Diseño a dos columnas en el ${Math.round(cv.columnRatio * 100)}% de los renglones.` });
    tips.push('Pasa tu hoja de vida a una sola columna. Muchos ATS leen de izquierda a derecha y mezclan el texto de la barra lateral con la experiencia.');
  } else if (cv.columnRatio > 0.15) {
    score -= 12;
    checks.push({ status: 'warn', text: `Algunos renglones (${Math.round(cv.columnRatio * 100)}%) tienen texto en dos bloques separados.` });
    tips.push('Evita poner fechas o datos en una columna aparte del texto principal; escríbelos en el mismo renglón.');
  } else {
    checks.push({ status: 'ok', text: 'Diseño de una sola columna, fácil de leer en orden.' });
  }

  if (cv.tables > 0) {
    score -= 15;
    checks.push({ status: 'bad', text: `Tiene ${cv.tables} ${cv.tables === 1 ? 'tabla' : 'tablas'}.` });
    tips.push('Quita las tablas: varios ATS las leen en desorden o se saltan su contenido. Usa títulos y viñetas simples.');
  }

  if (cv.images > 0) {
    score -= 10;
    checks.push({ status: 'warn', text: `Tiene ${cv.images} ${cv.images === 1 ? 'imagen' : 'imágenes'} (foto, íconos o gráficos).` });
    tips.push('Los ATS ignoran las imágenes: si una habilidad, un dato o tu nivel de idioma está en un ícono o una barra gráfica, escríbelo como texto.');
  } else {
    checks.push({ status: 'ok', text: 'Sin imágenes que oculten información.' });
  }

  const odd = (cv.text.match(/[-�]|\p{Extended_Pictographic}/gu) ?? []).length;
  if (odd > 0 && odd / cv.text.length > 0.002) {
    score -= 15;
    checks.push({ status: 'bad', text: `Hay ${odd} símbolos que el ATS no reconoce (íconos de fuente o emojis).` });
    tips.push('Reemplaza los íconos de teléfono, correo o ubicación por palabras ("Teléfono:", "Correo:") y quita los emojis.');
  } else if (odd > 0) {
    score -= 5;
    checks.push({ status: 'warn', text: `Hay ${odd} ${odd === 1 ? 'símbolo' : 'símbolos'} poco comunes.` });
  }

  const base = normalize(cv.fileName.replace(/\.[^.]+$/, ''));
  if (/^(cv|hv|hoja de vida|curriculum|resume|documento|document|sin titulo|untitled|final|nuevo)[\s_\-()\d]*$/.test(base)) {
    score -= 5;
    checks.push({ status: 'warn', text: `El archivo se llama "${cv.fileName}".` });
    tips.push('Nombra el archivo con tu nombre y cargo, por ejemplo "HV_Ana_Perez_Analista_de_Datos.pdf": así el reclutador lo encuentra rápido.');
  }

  return {
    id: 'legibilidad', label: 'Legibilidad para el ATS', short: 'Legibilidad', weight: 15, score: clamp(score), measured: true, checks, tips,
    explanation:
      'Revisa si el ATS puede leer todo tu texto en orden. Parte de 100 y resta por dos columnas (hasta 30), tablas (15), imágenes (10), símbolos raros (hasta 15) y un nombre de archivo genérico (5).',
  };
};

const CITIES = [
  'bogota', 'medellin', 'cali', 'barranquilla', 'cartagena', 'bucaramanga', 'pereira', 'manizales', 'armenia', 'ibague',
  'santa marta', 'cucuta', 'villavicencio', 'pasto', 'neiva', 'monteria', 'tulua', 'palmira', 'buga', 'cartago', 'la union',
  'popayan', 'valledupar', 'sincelejo', 'tunja', 'envigado', 'itagui', 'bello', 'soacha', 'yumbo', 'jamundi',
  'ciudad de mexico', 'cdmx', 'guadalajara', 'monterrey', 'lima', 'santiago', 'buenos aires', 'quito', 'guayaquil', 'madrid',
  'barcelona', 'valencia', 'miami', 'new york', 'toronto', 'montreal', 'vancouver', 'valle del cauca', 'antioquia', 'cundinamarca',
];

const contact = (text: string, needsPortfolio: boolean): CategoryResult => {
  const checks: Check[] = [];
  const tips: string[] = [];
  let score = 0;

  const email = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/);
  if (email) {
    score += 35;
    checks.push({ status: 'ok', text: 'Incluye correo electrónico.' });
    if (email.index !== undefined && email.index > text.length * 0.3) {
      score -= 10;
      checks.push({ status: 'warn', text: 'El correo aparece lejos del inicio del documento.' });
      tips.push('Pon tus datos de contacto al principio, justo debajo de tu nombre.');
    }
  } else {
    checks.push({ status: 'bad', text: 'No encontramos un correo electrónico.' });
    tips.push('Agrega tu correo electrónico como texto (no como ícono ni enlace oculto). Sin él, el reclutador no puede contactarte.');
  }

  const phone = text.match(/(\+?\d[\d\s().-]{6,}\d)/g)?.find((m) => {
    const digits = m.replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 15 && !/^(19|20)\d{2}(19|20)\d{2}$/.test(digits);
  });
  if (phone) {
    score += 25;
    checks.push({ status: 'ok', text: 'Incluye número de teléfono.' });
  } else {
    checks.push({ status: 'bad', text: 'No encontramos un número de teléfono.' });
    tips.push('Agrega tu celular con el indicativo del país (por ejemplo +57 300 123 4567).');
  }

  const city = CITIES.find((c) => has(text, c)) ?? COUNTRIES.map((c) => normalize(c.label)).find((c) => has(text, c));
  if (city) {
    score += 15;
    checks.push({ status: 'ok', text: 'Incluye ciudad o país de residencia.' });
  } else {
    checks.push({ status: 'warn', text: 'No encontramos tu ciudad o país.' });
    tips.push('Escribe tu ciudad y país (por ejemplo "Cali, Colombia"): muchos ATS filtran a los candidatos por ubicación.');
  }

  const linkedin = /linkedin\.com\/in\//.test(text) || has(text, 'linkedin');
  const web = /(github\.com|gitlab\.com|behance\.net|dribbble\.com|portafolio|portfolio|https?:\/\/(?!(www\.)?linkedin))/.test(text);
  if (needsPortfolio) {
    if (linkedin) score += 15;
    if (web) score += 10;
    checks.push({ status: linkedin ? 'ok' : 'warn', text: linkedin ? 'Incluye LinkedIn.' : 'No incluye LinkedIn.' });
    checks.push({ status: web ? 'ok' : 'warn', text: web ? 'Incluye portafolio o repositorio.' : 'No incluye portafolio ni repositorio.' });
    if (!web) tips.push('En tu área esperan ver tu trabajo: agrega el enlace a tu portafolio, GitHub o Behance.');
  } else {
    if (linkedin) score += 25;
    checks.push({ status: linkedin ? 'ok' : 'warn', text: linkedin ? 'Incluye LinkedIn.' : 'No incluye LinkedIn.' });
  }
  if (!linkedin) tips.push('Agrega la dirección de tu perfil de LinkedIn (linkedin.com/in/tu-nombre).');

  return {
    id: 'contacto', label: 'Datos de contacto', short: 'Contacto', weight: 10, score: clamp(score), measured: true, checks, tips,
    explanation: needsPortfolio
      ? 'Suma correo (35), teléfono (25), ciudad o país (15), LinkedIn (15) y portafolio o repositorio (10). Resta 10 si el contacto no está al inicio.'
      : 'Suma correo (35), teléfono (25), ciudad o país (15) y LinkedIn (25). Resta 10 si el contacto no está al inicio.',
  };
};

const sections = (lines: string[], experience: ExperienceLevel): CategoryResult => {
  const checks: Check[] = [];
  const tips: string[] = [];
  const headingLines = lines.map((l) => l.replace(/[:|•·\-–—_*#]+/g, ' ').replace(/\s+/g, ' ').trim()).filter((l) => l && l.length <= 45);
  const found = (patterns: string[]) => headingLines.some((l) => patterns.some((p) => l === p || l.startsWith(`${p} `)));

  let score = 0;
  for (const [id, sec] of Object.entries(SECTION_HEADINGS)) {
    let patterns = sec.patterns;
    let label = sec.label;
    if (id === 'experiencia' && experience === 'sin') {
      patterns = [...patterns, 'proyectos', 'practicas', 'practica', 'voluntariado', 'projects'];
      label = 'Experiencia, prácticas o proyectos';
    }
    const ok = found(patterns);
    const points = sec.required ? 20 : 10;
    if (ok) score += points;
    checks.push({ status: ok ? 'ok' : sec.required ? 'bad' : 'warn', text: `${label}: ${ok ? 'encontrada' : 'no encontrada'}` });
    if (!ok)
      tips.push(
        sec.required
          ? `Agrega una sección con el título "${label}". Usa ese nombre exacto: los ATS buscan títulos estándar para ubicar cada parte de tu CV.`
          : `Si tienes ${label.toLowerCase()}, agrégalos en su propia sección: suman puntos en muchos filtros.`,
      );
  }

  return {
    id: 'secciones', label: 'Estructura y secciones', short: 'Secciones', weight: 15, score: clamp(score), measured: true, checks, tips,
    explanation:
      'Los ATS dividen tu CV por títulos. Suma 20 por cada sección esencial (perfil, experiencia, educación y habilidades) y 10 por idiomas y por cursos o certificaciones.',
  };
};

const offerTerms = (offer: string) => {
  const norm = normalize(offer);
  const dictionary = JOB_AREAS.flatMap((a) => a.keywords);
  const fromDictionary = dictionary.filter((variants) => variants.some((v) => has(norm, v)));
  const freq = new Map<string, number>();
  for (const word of norm.match(/[a-z][a-z0-9+#.]{3,}/g) ?? []) {
    const w = word.replace(/\.+$/, '');
    if (STOPWORDS.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const known = new Set(fromDictionary.flat());
  const frequent = [...freq.entries()]
    .filter(([w, n]) => n >= 2 && !known.has(w))
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.max(0, 25 - fromDictionary.length))
    .map(([w]) => [w]);
  return [...fromDictionary, ...frequent].slice(0, 30);
};

const keywordsCategory = (text: string, opts: ATSOptions): { result: CategoryResult; found: string[]; missing: string[]; source: ATSResult['keywords']['source'] } => {
  const checks: Check[] = [];
  const tips: string[] = [];
  const useOffer = opts.offer.trim().split(/\s+/).length >= 30;
  const area = JOB_AREAS.find((a) => a.value === opts.area);
  const targets = useOffer ? offerTerms(opts.offer) : area?.keywords ?? [];
  const source: ATSResult['keywords']['source'] = useOffer ? 'oferta' : targets.length ? 'area' : 'ninguna';

  if (!targets.length) {
    checks.push({ status: 'info', text: 'No hay palabras clave para comparar: elige un área o pega el texto de la oferta.' });
    return {
      result: {
        id: 'palabras', label: 'Palabras clave del cargo', short: 'Palabras clave', weight: 25, score: 0, measured: false, checks,
        tips: ['Pega el texto de la oferta de empleo para medir qué tanto coincide tu CV con lo que pide la empresa.'],
        explanation: 'No se evaluó porque no hay una oferta ni un área con palabras clave. No cuenta en el puntaje total.',
      },
      found: [], missing: [], source,
    };
  }

  const found: string[] = [];
  const missing: string[] = [];
  let stuffed: string | null = null;
  for (const variants of targets) {
    const hit = variants.find((v) => has(text, v));
    if (hit) {
      found.push(variants[0]);
      if (countOf(text, hit) > 12) stuffed = hit;
    } else missing.push(variants[0]);
  }
  const coverage = found.length / targets.length;
  // Un CV competitivo suele cubrir cerca del 60% de las palabras clave de su cargo.
  let score = Math.min(100, (coverage / 0.6) * 100);

  checks.push({
    status: coverage >= 0.6 ? 'ok' : coverage >= 0.35 ? 'warn' : 'bad',
    text: `Coinciden ${found.length} de ${targets.length} palabras clave (${Math.round(coverage * 100)}%) ${useOffer ? 'de la oferta' : `habituales en ${area?.label.toLowerCase()}`}.`,
  });

  const title = normalize(opts.jobTitle.trim());
  if (title) {
    const titleWords = title.split(/\s+/).filter((w) => w.length > 2 && !STOPWORDS.has(w));
    // Acepta femenino y plural: "desarrollador" encuentra "desarrolladora" o "desarrolladores".
    const stem = (w: string) => (w.length > 5 ? w.replace(/(as|os|es|a|o|e)$/, '') : w);
    const hasWord = (w: string) => new RegExp(`(^|[^a-z0-9])${escapeRe(stem(w))}[a-z]{0,3}(?=$|[^a-z0-9])`).test(text);
    const exact = has(text, title) || (titleWords.length > 0 && new RegExp(titleWords.map((w) => `${escapeRe(stem(w))}[a-z]{0,3}`).join('[^a-z0-9]+')).test(text));
    const partial = titleWords.length > 0 && titleWords.filter(hasWord).length / titleWords.length >= 0.6;
    score = score * 0.85 + (exact ? 15 : partial ? 8 : 0);
    checks.push({
      status: exact ? 'ok' : partial ? 'warn' : 'bad',
      text: exact ? `El cargo "${opts.jobTitle.trim()}" aparece tal cual en tu CV.` : partial ? `El cargo aparece solo en parte.` : `El cargo "${opts.jobTitle.trim()}" no aparece en tu CV.`,
    });
    if (!exact) tips.push(`Escribe el nombre exacto del cargo ("${opts.jobTitle.trim()}") en tu perfil profesional: los reclutadores filtran por ese término.`);
  }

  if (stuffed) {
    score -= 10;
    checks.push({ status: 'warn', text: `"${stuffed}" se repite demasiadas veces.` });
    tips.push('No repitas palabras clave de forma artificial: algunos ATS lo detectan y el reclutador lo nota al leer.');
  }

  if (missing.length) {
    tips.push(
      `Si de verdad las manejas, incluye estas palabras clave en tu experiencia o habilidades: ${list(missing.slice(0, 8))}. No agregues las que no dominas: te las preguntarán en la entrevista.`,
    );
  }

  return {
    result: {
      id: 'palabras', label: 'Palabras clave del cargo', short: 'Palabras clave', weight: 25, score: clamp(score), measured: true, checks, tips,
      explanation: useOffer
        ? 'Compara tu CV con los términos de la oferta que pegaste. 60% de coincidencia o más equivale a 100 puntos; el nombre exacto del cargo pesa el 15% de esta nota.'
        : 'Compara tu CV con las palabras clave más pedidas en tu área. 60% de coincidencia o más equivale a 100 puntos. Pega la oferta real para una medición más exacta.',
    },
    found, missing, source,
  };
};

const METRIC_RE =
  /(\d+([.,]\d+)?\s?%|[$€]\s?\d|\b\d+([.,]\d+)?\s?(millones|millon|mil|k|usd|cop|clientes|usuarios|personas|empleados|proyectos|ventas|horas|dias|semanas|meses|tiendas|sedes|equipos|unidades|pedidos|tickets|estudiantes|pacientes|hectareas|toneladas)\b|\b(x|por)\s?\d+\b|\b\d+\s?(veces|x)\b)/;

const achievements = (lines: string[], text: string, experience: ExperienceLevel): CategoryResult => {
  const checks: Check[] = [];
  const tips: string[] = [];
  const metricLines = lines.filter((l) => METRIC_RE.test(l));
  const metrics = metricLines.length;
  const verbs = new Set(ACTION_VERBS.filter((v) => has(text, v)));
  const goal = experience === 'sin' ? 2 : experience === 'junior' ? 3 : 5;

  const metricScore = Math.min(100, (metrics / goal) * 100);
  const verbScore = Math.min(100, (verbs.size / 6) * 100);
  const score = metricScore * 0.6 + verbScore * 0.4;

  checks.push({
    status: metrics >= goal ? 'ok' : metrics > 0 ? 'warn' : 'bad',
    text: `${metrics} ${metrics === 1 ? 'logro con cifras' : 'logros con cifras'} (porcentajes, dinero, cantidades). Para tu nivel se esperan al menos ${goal}.`,
  });
  checks.push({
    status: verbs.size >= 6 ? 'ok' : verbs.size >= 3 ? 'warn' : 'bad',
    text: `${verbs.size} verbos de acción distintos${verbs.size ? ` (${list([...verbs].slice(0, 5))})` : ''}.`,
  });

  if (metrics < goal)
    tips.push('Cuantifica tus logros: en vez de "encargado de ventas" escribe "aumenté las ventas un 20% en 6 meses" o "atendí 40 clientes al día".');
  if (verbs.size < 6)
    tips.push('Empieza cada viñeta con un verbo de acción en pasado: lideré, implementé, reduje, optimicé, logré, coordiné.');

  return {
    id: 'logros', label: 'Logros medibles y verbos de acción', short: 'Logros', weight: 15, score: clamp(score), measured: true, checks, tips,
    explanation: `El 60% de la nota sale de los logros con cifras (meta: ${goal} para tu nivel) y el 40% de los verbos de acción distintos (meta: 6).`,
  };
};

const writing = (cv: ExtractedCV, text: string, words: number, experience: ExperienceLevel): CategoryResult => {
  const checks: Check[] = [];
  const tips: string[] = [];
  const level = EXPERIENCE_LEVELS.find((l) => l.value === experience)!;
  const [min, max] = level.words;

  let lengthScore: number;
  if (words >= min && words <= max) {
    lengthScore = 100;
    checks.push({ status: 'ok', text: `${words} palabras: dentro de lo ideal para tu nivel (${min} a ${max}).` });
  } else if (words < min) {
    lengthScore = (words / min) * 100;
    checks.push({ status: 'warn', text: `${words} palabras: es corto para tu nivel (ideal ${min} a ${max}).` });
    tips.push('Tu CV es corto: describe mejor tus funciones y logros en cada experiencia. Los ATS necesitan texto para encontrar coincidencias.');
  } else {
    lengthScore = Math.max(0, 100 - ((words - max) / max) * 100);
    checks.push({ status: 'warn', text: `${words} palabras: es largo para tu nivel (ideal ${min} a ${max}).` });
    tips.push('Recorta lo que no aporte al cargo: experiencias muy antiguas, funciones repetidas o cursos sin relación.');
  }

  const maxPages = experience === 'sin' || experience === 'junior' ? 1 : 2;
  let pageScore = 100;
  if (cv.pages > maxPages) {
    pageScore = Math.max(0, 100 - (cv.pages - maxPages) * 40);
    checks.push({ status: 'warn', text: `${cv.pages} páginas. Para tu nivel se recomienda máximo ${maxPages}.` });
    tips.push(`Ajusta tu hoja de vida a ${maxPages === 1 ? 'una página' : 'dos páginas'} como máximo.`);
  } else {
    checks.push({ status: 'ok', text: `${cv.pages} ${cv.pages === 1 ? 'página' : 'páginas'}: extensión adecuada.` });
  }

  const sentences = text.split(/[.!?\n]+/).map((s) => s.trim().split(/\s+/).length);
  const longOnes = sentences.filter((n) => n > 40).length;
  const sentenceScore = longOnes === 0 ? 100 : Math.max(0, 100 - longOnes * 34);
  if (longOnes) {
    checks.push({ status: 'warn', text: `${longOnes} ${longOnes === 1 ? 'frase muy larga' : 'frases muy largas'} (más de 40 palabras).` });
    tips.push('Divide los párrafos largos en viñetas cortas de una o dos líneas: se leen mejor y el ATS identifica mejor cada logro.');
  }

  const firstPerson = countOf(text, 'yo') + countOf(text, 'i am') + countOf(text, "i'm");
  const pronounScore = firstPerson <= 2 ? 100 : Math.max(0, 100 - (firstPerson - 2) * 25);
  if (firstPerson > 2) {
    checks.push({ status: 'warn', text: `Usa "yo" ${firstPerson} veces.` });
    tips.push('Escribe sin pronombres: "Lideré un equipo de 5 personas" en vez de "Yo lideré un equipo…".');
  }

  const upperWords = cv.text.match(/\b[A-ZÁÉÍÓÚÑ]{4,}\b/g)?.length ?? 0;
  const capsScore = words && upperWords / words > 0.25 ? 50 : 100;
  if (capsScore < 100) {
    checks.push({ status: 'warn', text: 'Demasiado texto en MAYÚSCULAS.' });
    tips.push('Usa mayúsculas solo en los títulos de sección: el texto en mayúsculas se lee peor.');
  }

  const score = lengthScore * 0.5 + pageScore * 0.25 + sentenceScore * 0.1 + pronounScore * 0.1 + capsScore * 0.05;
  return {
    id: 'redaccion', label: 'Extensión y redacción', short: 'Redacción', weight: 10, score: clamp(score), measured: true, checks, tips,
    explanation:
      'Pesa la cantidad de palabras para tu nivel (50%), el número de páginas (25%), frases cortas (10%), escribir sin "yo" (10%) y no abusar de las mayúsculas (5%).',
  };
};

const MONTHS: Record<string, number> = {
  ene: 0, enero: 0, jan: 0, january: 0, feb: 1, febrero: 1, february: 1, mar: 2, marzo: 2, march: 2, abr: 3, abril: 3, apr: 3, april: 3,
  may: 4, mayo: 4, jun: 5, junio: 5, june: 5, jul: 6, julio: 6, july: 6, ago: 7, agosto: 7, aug: 7, august: 7, sep: 8, sept: 8,
  septiembre: 8, setiembre: 8, september: 8, oct: 9, octubre: 9, october: 9, nov: 10, noviembre: 10, november: 10, dic: 11,
  diciembre: 11, dec: 11, december: 11,
};

/** Suma los años de los rangos de fechas (sin contar dos veces los que se cruzan). */
export const experienceYears = (text: string, now = new Date()): number | null => {
  const month = `(?:(${Object.keys(MONTHS).join('|')})\\.?\\s*(?:de\\s*)?|(\\d{1,2})\\s*[/-]\\s*)?`;
  const re = new RegExp(`${month}((?:19|20)\\d{2})\\s*(?:-|–|—|a|al|hasta|to)\\s*(?:${month}((?:19|20)\\d{2})|(actual|actualmente|presente|la fecha|hoy|current|present|now))`, 'g');
  const nowValue = now.getFullYear() + now.getMonth() / 12;
  const ranges: [number, number][] = [];
  for (const m of text.matchAll(re)) {
    const m1 = m[1] ? MONTHS[m[1]] : m[2] ? Number(m[2]) - 1 : 0;
    const start = Number(m[3]) + Math.min(11, Math.max(0, m1)) / 12;
    const m2 = m[4] ? MONTHS[m[4]] : m[5] ? Number(m[5]) - 1 : 11;
    const end = m[7] ? nowValue : Number(m[6]) + Math.min(11, Math.max(0, m2)) / 12;
    if (start <= end && start >= 1970 && end <= nowValue + 0.1) ranges.push([start, end]);
  }
  if (!ranges.length) return null;
  ranges.sort((a, b) => a[0] - b[0]);
  let total = 0;
  let [cs, ce] = ranges[0];
  for (const [s, e] of ranges.slice(1)) {
    if (s <= ce) ce = Math.max(ce, e);
    else {
      total += ce - cs;
      [cs, ce] = [s, e];
    }
  }
  total += ce - cs;
  return Math.round(total * 10) / 10;
};

const detectLanguage = (text: string): 'es' | 'en' | 'otro' => {
  const es = ['de', 'la', 'que', 'el', 'en', 'los', 'del', 'con', 'para', 'por', 'una'].reduce((n, w) => n + countOf(text, w), 0);
  const en = ['the', 'and', 'of', 'to', 'in', 'with', 'for', 'on', 'my', 'at', 'as'].reduce((n, w) => n + countOf(text, w), 0);
  if (es + en < 10) return 'otro';
  return es >= en ? 'es' : 'en';
};

const profileFit = (cv: ExtractedCV, text: string, opts: ATSOptions, years: number | null, language: ATSResult['stats']['language']): CategoryResult => {
  const checks: Check[] = [];
  const tips: string[] = [];
  let score = 0;

  // Estudios
  const wanted = EDUCATION_LEVELS.find((e) => e.value === opts.education)!;
  const detected = [...EDUCATION_LEVELS].reverse().find((e) => EDUCATION_MARKERS[e.value].some((m) => has(text, m)));
  if (!detected) {
    score += 10;
    checks.push({ status: 'bad', text: 'No encontramos tu nivel de estudios en el CV.' });
    tips.push(`Escribe tu título completo con la palabra que usan los ATS (por ejemplo "${wanted.label.split(' (')[0]} en …"), la institución y el año.`);
  } else if (detected.rank >= wanted.rank) {
    score += 35;
    checks.push({ status: 'ok', text: `Estudios: tu CV muestra nivel ${detected.label.split(' (')[0].toLowerCase()}.` });
  } else {
    score += 15;
    checks.push({ status: 'warn', text: `Elegiste ${wanted.label.split(' (')[0].toLowerCase()}, pero el CV solo deja ver ${detected.label.split(' (')[0].toLowerCase()}.` });
    tips.push(`Si eres ${wanted.label.split(' (')[0].toLowerCase()}, escríbelo explícitamente en Educación: el ATS solo reconoce lo que está escrito.`);
  }

  // Experiencia
  const level = EXPERIENCE_LEVELS.find((l) => l.value === opts.experience)!;
  if (opts.experience === 'sin') {
    score += 35;
    checks.push({ status: 'info', text: 'Sin experiencia: se valora que muestres prácticas, proyectos o voluntariados.' });
  } else if (years === null) {
    score += 5;
    checks.push({ status: 'bad', text: 'No encontramos fechas en tu experiencia (mes y año de inicio y fin).' });
    tips.push('Pon fechas a cada experiencia con el formato "Ene 2022 – Actual" o "03/2020 – 12/2023": los ATS calculan con ellas tus años de experiencia.');
  } else if (years >= level.minYears) {
    score += 35;
    checks.push({ status: 'ok', text: `Experiencia calculada: ${formatYears(years)} años, acorde con nivel ${level.label.split(' (')[0].toLowerCase()}.` });
  } else {
    score += Math.round(35 * (years / level.minYears));
    checks.push({ status: 'warn', text: `Experiencia calculada: ${formatYears(years)} años; para ${level.label.split(' (')[0].toLowerCase()} se esperan al menos ${level.minYears}.` });
    tips.push('Revisa que todas tus experiencias tengan fechas completas; si de verdad tienes menos años, postúlate a un nivel acorde para no quedar filtrado.');
  }

  // Idioma según el país
  const country = COUNTRIES.find((c) => c.value === opts.country)!;
  if (language === country.lang) {
    score += 20;
    checks.push({ status: 'ok', text: `Idioma del CV (${language === 'es' ? 'español' : 'inglés'}) acorde con ${country.label}.` });
  } else if (country.lang === 'en') {
    checks.push({ status: 'bad', text: `Para ${country.label} los ATS esperan la hoja de vida en inglés.` });
    tips.push(`Prepara una versión en inglés de tu hoja de vida para ${country.label} (con el término "Resume" o "CV").`);
  } else {
    score += 10;
    checks.push({ status: 'warn', text: `Tu CV parece estar en inglés; para ${country.label} lo usual es español.` });
    tips.push(`Salvo que la oferta lo pida en inglés, envía tu hoja de vida en español para ${country.label}.`);
  }

  // Datos personales según el país
  const personal = [
    ['fecha de nacimiento', 'edad'],
    ['estado civil', 'casado', 'soltero', 'casada', 'soltera'],
    ['cedula', 'c.c.', 'documento de identidad', 'pasaporte n', 'dni', 'curp'],
    ['religion', 'sexo:', 'genero:', 'date of birth', 'marital status'],
  ];
  const hits = personal.filter((group) => group.some((w) => has(text, w)));
  const strict = STRICT_PRIVACY_COUNTRIES.includes(opts.country);
  const photo = cv.kind === 'pdf' && cv.images > 0;
  let privacy = 10;
  if (strict) {
    privacy -= hits.length * 4 + (photo ? 4 : 0);
    if (hits.length || photo) {
      checks.push({ status: 'bad', text: `Incluye datos personales${photo ? ' o foto' : ''} que en ${country.label} no se ponen en una hoja de vida.` });
      tips.push(`En ${country.label} quita la foto, la edad, el estado civil y el número de documento: por leyes antidiscriminación muchos ATS y reclutadores descartan esos CV.`);
    } else checks.push({ status: 'ok', text: 'Sin datos personales innecesarios para este país.' });
  } else {
    const hasId = hits.some((group) => group.includes('cedula'));
    if (hasId) {
      privacy -= 3;
      checks.push({ status: 'warn', text: 'Incluye tu número de documento.' });
      tips.push('No pongas tu número de cédula en la hoja de vida: no lo pide el ATS y te expone a suplantación. Lo entregarás si te contratan.');
    } else checks.push({ status: 'ok', text: 'Datos personales: nada que te ponga en riesgo.' });
  }
  score += Math.max(0, privacy);

  // Jornada (informativo: no cambia el puntaje)
  const schedule = SCHEDULES.find((s) => s.value === opts.schedule);
  const scheduleWords: Record<string, string[]> = {
    remoto: ['remoto', 'teletrabajo', 'home office', 'trabajo remoto', 'remote'],
    hibrido: ['hibrido', 'remoto', 'hybrid'],
    freelance: ['freelance', 'independiente', 'por proyecto', 'contratista'],
    practicas: ['practicas', 'practica', 'pasantia', 'estudiante', 'semestre', 'internship'],
    turnos: ['turnos', 'disponibilidad', 'fines de semana'],
    medio: ['medio tiempo', 'part time', 'disponibilidad'],
    completo: ['tiempo completo', 'disponibilidad', 'full time'],
  };
  if (schedule) {
    const mentions = (scheduleWords[schedule.value] ?? []).some((w) => has(text, w));
    checks.push({
      status: 'info',
      text: mentions ? `Mencionas tu disponibilidad para ${schedule.label.toLowerCase()}.` : `No mencionas tu disponibilidad para ${schedule.label.toLowerCase()} (no resta puntos).`,
    });
    if (!mentions) tips.push(`Cierra tu perfil con tu disponibilidad, por ejemplo: "Disponibilidad para trabajo ${schedule.label.toLowerCase()}".`);
  }

  return {
    id: 'ajuste', label: 'Ajuste al perfil y al país', short: 'Ajuste', weight: 10, score: clamp(score), measured: true, checks, tips,
    explanation:
      'Compara lo que elegiste con lo que el ATS puede leer: nivel de estudios (35), años de experiencia según las fechas (35), idioma esperado en el país (20) y datos personales según las costumbres del país (10). La jornada solo genera recomendaciones.',
  };
};

/* --------------------------------- total --------------------------------- */

const verdictFor = (total: number) =>
  total >= 85
    ? { label: 'Excelente', text: 'Tu hoja de vida está muy bien preparada para los filtros ATS.' }
    : total >= 70
      ? { label: 'Buena', text: 'Pasaría la mayoría de filtros ATS; con algunos ajustes puede destacar más.' }
      : total >= 50
        ? { label: 'Regular', text: 'Algunos ATS la descartarían. Los consejos de abajo te dicen qué corregir primero.' }
        : { label: 'Baja', text: 'Es probable que los ATS la descarten. Empieza por los consejos de abajo, en ese orden.' };

export const analyzeCV = (cv: ExtractedCV, opts: ATSOptions): ATSResult => {
  const text = normalize(cv.text).replace(/[ \t]+/g, ' ');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const words = cv.text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const area = JOB_AREAS.find((a) => a.value === opts.area);
  const years = experienceYears(text);
  const language = detectLanguage(text);

  const legibility = readability(cv, words);
  let categories: CategoryResult[];
  let kw: ATSResult['keywords'] = { found: [], missing: [], source: 'ninguna' };

  if (words < 60) {
    // Sin texto legible, el ATS no ve nada más: el resto queda en cero.
    const empty = (id: string, label: string, short: string, weight: number): CategoryResult => ({
      id, label, short, weight, score: 0, measured: true, checks: [{ status: 'bad', text: 'El ATS no pudo leer esta información.' }], tips: [],
      explanation: 'Queda en cero porque el ATS no pudo extraer el texto de tu archivo.',
    });
    categories = [
      legibility,
      empty('contacto', 'Datos de contacto', 'Contacto', 10),
      empty('secciones', 'Estructura y secciones', 'Secciones', 15),
      empty('palabras', 'Palabras clave del cargo', 'Palabras clave', 25),
      empty('logros', 'Logros medibles y verbos de acción', 'Logros', 15),
      empty('redaccion', 'Extensión y redacción', 'Redacción', 10),
      empty('ajuste', 'Ajuste al perfil y al país', 'Ajuste', 10),
    ];
  } else {
    const k = keywordsCategory(text, opts);
    kw = { found: k.found, missing: k.missing, source: k.source };
    categories = [
      legibility,
      contact(text, Boolean(area?.portfolio)),
      sections(lines, opts.experience),
      k.result,
      achievements(lines, text, opts.experience),
      writing(cv, text, words, opts.experience),
      profileFit(cv, text, opts, years, language),
    ];
  }

  const measured = categories.filter((c) => c.measured);
  const weightSum = measured.reduce((n, c) => n + c.weight, 0);
  const total = clamp(measured.reduce((n, c) => n + c.score * c.weight, 0) / weightSum);

  // Consejos primero de las categorías que más puntos le quitan al total.
  const topTips = [...measured]
    .sort((a, b) => b.weight * (100 - b.score) - a.weight * (100 - a.score))
    .flatMap((c) => c.tips.slice(0, 2))
    .slice(0, 6);

  return {
    total,
    verdict: verdictFor(total),
    categories,
    topTips,
    keywords: kw,
    stats: { words, pages: cv.pages, years, language },
  };
};
