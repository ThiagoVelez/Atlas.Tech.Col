/** Texto en minúsculas y sin tildes, para que "quimica" encuentre "Química". */
export const normalizeText = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
