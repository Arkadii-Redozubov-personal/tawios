import type { Locale } from './types';

// ISO 3166-1 country codes; names are localized by the built-in Intl data.
export const COUNTRY_CODES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');

export function countryOptions(locale: Locale) {
  const names = new Intl.DisplayNames([locale], { type: 'region' });
  const english = new Intl.DisplayNames(['en'], { type: 'region' });
  return COUNTRY_CODES.map((code) => ({ code, name: names.of(code) ?? code, english: english.of(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

export function normalizeCountrySearch(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLocaleLowerCase().trim();
}

export function resolveCountryCode(value: string): string | undefined {
  const normalized = normalizeCountrySearch(value);
  if (!normalized) return undefined;
  if (COUNTRY_CODES.includes(value.toUpperCase())) return value.toUpperCase();
  for (const locale of ['pl', 'uk', 'en', 'de'] as const) {
    const found = countryOptions(locale).find((option) => normalizeCountrySearch(option.name) === normalized);
    if (found) return found.code;
  }
  return undefined;
}
