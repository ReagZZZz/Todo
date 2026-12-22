/** Graduations rondes qui encadrent les valeurs : 1, 2 ou 5 fois une puissance de dix. */
export function ticks(min: number, max: number, wanted = 4): number[] {
  const range = max - min || Math.max(1, Math.abs(max) * 0.05);
  const raw = range / wanted;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((n) => n * power).find((candidate) => candidate >= raw)!;
  let from = Math.floor(min / step);
  let to = Math.ceil(max / step);
  if (from * step === min && max === min) from--;
  if (to === from) to++;
  if (max === min && to * step === max) to++;
  // Arrondi : 0,1 ajouté dix fois ne fait pas tout à fait un.
  return Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)));
}
