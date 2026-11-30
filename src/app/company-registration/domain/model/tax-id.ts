/** SUNAT modulo-11 weights for the first ten digits of a RUC. */
const RUC_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

/** Valid taxpayer prefixes (natural persons, non-domiciled, legal entities). */
const RUC_PREFIXES = ['10', '15', '16', '17', '20'];

/**
 * Peruvian RUC rule, identical to the backend TaxId value object: 11 digits, a valid prefix
 * and the SUNAT check digit. The backend validates again; this only gives early feedback.
 */
export function isValidRuc(value: string | null | undefined): boolean {
  const ruc = (value ?? '').trim();
  if (!/^\d{11}$/.test(ruc) || !RUC_PREFIXES.includes(ruc.substring(0, 2))) {
    return false;
  }
  const sum = RUC_WEIGHTS.reduce((total, weight, index) => total + Number(ruc[index]) * weight, 0);
  let check = 11 - (sum % 11);
  if (check === 10) check = 0;
  if (check === 11) check = 1;
  return check === Number(ruc[10]);
}
