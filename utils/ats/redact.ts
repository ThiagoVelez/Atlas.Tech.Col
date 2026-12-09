/**
 * Quita los datos personales del texto de una hoja de vida antes de mandarlo a la IA (Ley 1581:
 * solo lo necesario). Lo usan la página (antes de enviar) y el servidor (segunda limpieza).
 * Las fechas de la experiencia se conservan: la IA las necesita y no identifican a nadie.
 */
export const OMITTED = '[dato omitido]';

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const URL_RE = /\b(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|co|net|org|io|dev|me)\/\S*/gi;
const NUMBER_RUN = /\+?\d[\d\s().-]{5,}\d/g;
const YEAR_RANGE = /^(?:19|20)\d{2}\s*[-–.]\s*(?:19|20)\d{2}$/;

/** Teléfonos y documentos: 7 o más dígitos seguidos (con espacios o guiones), salvo rangos de años. */
const scrubNumbers = (text: string) =>
  text.replace(NUMBER_RUN, (m) => ((m.match(/\d/g)?.length ?? 0) >= 7 && !YEAR_RANGE.test(m.trim()) ? OMITTED : m));

export const scrubPersonal = (text: string) => scrubNumbers(text.replace(EMAIL, OMITTED).replace(URL_RE, OMITTED));

const PERSONAL_LINE =
  /\b(fecha de nacimiento|nacimiento|naci[oó]|c[eé]dula|c\.\s?c\.|documento|pasaporte|estado civil|direcci[oó]n|domicilio|barrio|edad|nacionalidad|libreta militar|sexo|g[eé]nero|eps|rh)\b/i;
const NAME_WORD = /^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+$|^[A-ZÁÉÍÓÚÑÜ]{2,}$/;
const NOT_NAME = /hoja|vida|curr[ií]cul|perfil|resumen|experiencia|educaci|formaci|habilidad|contacto|datos/i;

/** ¿Parece un nombre de persona? 2 a 5 palabras con mayúscula inicial, sin números. */
const looksLikeName = (line: string) => {
  const words = line.trim().split(/\s+/);
  return words.length >= 2 && words.length <= 5 && line.length <= 60 && !NOT_NAME.test(line) && words.every((w) => NAME_WORD.test(w) || /^(de|del|la|las|los|y)$/i.test(w));
};

/** Texto listo para la IA: sin nombre (primeras líneas), sin líneas de datos personales, sin contacto. */
export const redactCV = (text: string): string => {
  const lines = text.split('\n');
  let nameRemoved = false;
  let seen = 0;
  const out = lines.map((line) => {
    if (!line.trim()) return line;
    seen += 1;
    if (!nameRemoved && seen <= 4 && looksLikeName(line)) {
      nameRemoved = true;
      return '[nombre omitido]';
    }
    if (PERSONAL_LINE.test(line) && line.length < 120) return '[dato personal omitido]';
    return line;
  });
  return scrubPersonal(out.join('\n')).replace(/\n{3,}/g, '\n\n').trim();
};
