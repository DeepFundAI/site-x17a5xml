// X17A5XML Local v1.0.1 — Canonical SEC EDGAR Form X-17A-5 Part III XML Version 10 (March 2026 · EDGAR Rel 26.1) Spec & 331 EDGAR State Codes.

export const SPEC_META = Object.freeze({
  productName: 'X17A5XML Local',
  version: '1.0.1',
  specVersion: 'Version 10 (March 2026 · EDGAR Release 26.1)',
  nsFiler: 'http://www.sec.gov/edgar/seventeenafiler',
  nsCommon: 'http://www.sec.gov/edgar/common',
  nsState: 'http://www.sec.gov/edgar/statecodes'
});

export const SUBMISSION_TYPES = Object.freeze(['X-17A-5', 'X-17A-5/A']);
export const LIVE_TEST_FLAGS = Object.freeze(['TEST', 'LIVE']);
export const YES_NO_VALUES = Object.freeze(['Y', 'N']);
export const NOTARIZED_VALUES = Object.freeze(['', 'Y', 'N']);

export const REGISTRANT_BD_VALUE = 'Broker-dealer';
export const REGISTRANT_SD_VALUES = Object.freeze([
  '',
  'Security-based swap dealer',
  'Major security-based swap participant'
]);
export const SUB_REGISTRANT_BD_VALUE = 'OTC derivatives dealer';
// Exact XSD string (NO trailing period! SEC PDF §4.6 mistakenly prints a trailing period).
export const SUB_REGISTRANT_SD_VALUE = 'Filing pursuant to a Commission substituted compliance order';
export const PDF_ERRATUM_SUB_SD_WITH_PERIOD = 'Filing pursuant to a Commission substituted compliance order.';

// Exact XSD strings (SEC PDF §4.7 misprints "Accountant not resident of US or its possessions.").
export const ACCOUNTANT_TYPES = Object.freeze([
  'Certified Public Accountant',
  'Certified Public Accountant not resident in United States or any of its possessions'
]);
export const PDF_ERRATUM_ACCOUNTANT = 'Accountant not resident of US or its possessions.';

export const ALLOWED_DOC_EXTS = Object.freeze(['pdf', 'txt', 'htm', 'xml']);
export const ALLOWED_DOC_TYPES = Object.freeze(['FULL']);

export const XSD_PATTERNS = Object.freeze({
  cik: /^\d{1,10}$/,
  cccLen: /^\S{8}$/,
  cccHasDigit: /\d/,
  cccHasSpecial: /[@#$*]/,
  dateToken: /^\d{1,2}-\d{1,2}-\d{4}$/,
  dateMmDdYyyy: /^\d{2}-\d{2}-\d{4}$/,
  fileNumber: /^(?:\d{1,3}-\d{1,8}-[a-zA-Z0-9]{1,4}|\d{1,3}-\d{1,8}|24R-\d{1,8}-[a-zA-Z0-9]{1,4}|24R-\d{1,8})$/,
  file008: /^(?:008|8)-\d{1,8}(?:-[a-zA-Z0-9]{1,4})?$/,
  file026: /^(?:026|26)-\d{1,8}(?:-[a-zA-Z0-9]{1,4})?$/,
  email: /^([a-zA-Z0-9_\-.]+)@((\[[0-9_]{1,3}\.[0-9_]{1,3}\.[_0-9_]{1,3}\.)|(([_a-zA-Z0-9_\-]+\.)+))([_a-zA-Z_]{2,7}|[_0-9_]{1,3})(\]?)$/,
  phone: /^[a-zA-Z0-9\s#(),.\-]{1,20}$/,
  zip: /^[0-9A-Za-z #\-]{1,10}$/,
  nameType: /^[A-Za-z0-9!#-$%():;'@*+\-/=?^_`~{|},. \\\s<>&"[\]]{1,30}$/,
  docDescType: /^[A-Za-z0-9!#-$%():;'@*+\-/=?^_`~{|},. \\\s<>&"[\]]{1,255}$/,
  xsdDocName: /^([a-zA-Z0-9]+[\w._\-]*)(\.((htm)|(txt)|(pdf)|(xml)|(jpg)|(gif)|(fil)|(xsd)))$/i,
  strictDocName: /^[a-z][a-z0-9._\-]{0,27}\.(pdf|txt|htm|xml)$/,
  base64Clean: /^[A-Za-z0-9+/]*={0,2}$/
});

// 308 active EDGAR 2-char codes from eis_stateCodes.xsd (excluding XX unknown and 22 obsolete tail codes)
const ACTIVE_CODES_STR = [
  'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX X1 UT VT VA WA WV WI WY',
  'A0 A1 A2 A3 A4 A5 A6 A7 A8 A9 B0 Z4',
  'B2 Y6 B3 B4 B5 B6 B7 1A B8 B9 C1 1B 1C C3 C4 1D C5 C6 C7 C8 1F C9 D1 G6 D0 D2 D3 1E B1 D4 D5 D6 D9 E0 X2 E2 E3 E4 E8 E9 F0 F2 F3 F4 F6 F7 F8 F9 G0 Y3',
  'G1 G2 L7 1M G3 G4 2N G7 1G G9 G8 H1 H2 H3 H4 1J 1H H5 H7 H6 H8 H9 I0 I3 I4 2C I5 I6 2Q 2M J0 J1 J3 J4 J5 J6 GU J8 Y7 J9 S0 K0 K1 K4 X4 K2 K3 K5 K6 K7',
  'K8 K9 L0 L2 Y8 L3 L6 L8 M0 Y9 M2 1P M3 J2 M4 M5 M6 1N M7 1R M8 M9 N0 N1 N2 1Q N4 N5 1U N6 N7 N8 N9 O0 O1 1T O2 O3 O4 2P O5 1K 1S O9 P0 Z5 P1 P2 P3 E1',
  'T6 P5 P6 P7 P8 1W Q2 Q3 Q4 Q5 Q6 Q7 1V Q8 P4 R0 1Y 1X R1 R2 R4 R5 R6 R8 R9 S1 PR S3 S4 S5 1Z S6 Z0 U8 U7 U9 Z1 V0 V1 Y0 S8 S9 T0 T1 Z2 T2 T8 U0 2B 2A',
  'D7 U1 T3 1L U3 F1 V2 V3 L9 V6 V7 V8 V9 F5 2D W0 W1 Z3 W2 W3 W4 W5 W6 W8 2E W7 2G W9 2H C0 X0 2J X3 2K 2L X5 Q1 D8 VI X8 U5 T7 Y4 Y5'
].join(' ');

export const ACTIVE_EDGAR_STATE_CODES = Object.freeze(new Set(ACTIVE_CODES_STR.split(/\s+/).filter(Boolean)));
export const UNKNOWN_EDGAR_STATE_CODE = 'XX';
export const OBSOLETE_EDGAR_STATE_CODES = Object.freeze(new Set([
  'C2', 'E5', 'E7', 'G5', 'I7', 'X9', 'I8', 'I9', 'L1', 'L4', 'L5',
  'M1', 'O6', 'Q9', 'R3', 'T4', 'U2', 'U4', 'U6', 'X7', '2F', 'Y2'
]));

export const COMMON_STATE_OPTIONS = Object.freeze([
  ['NY', 'NY - New York'],
  ['CA', 'CA - California'],
  ['IL', 'IL - Illinois'],
  ['TX', 'TX - Texas'],
  ['FL', 'FL - Florida'],
  ['MA', 'MA - Massachusetts'],
  ['NJ', 'NJ - New Jersey'],
  ['CT', 'CT - Connecticut'],
  ['DE', 'DE - Delaware'],
  ['DC', 'DC - District of Columbia'],
  ['PA', 'PA - Pennsylvania'],
  ['OH', 'OH - Ohio'],
  ['GA', 'GA - Georgia'],
  ['NC', 'NC - North Carolina'],
  ['VA', 'VA - Virginia'],
  ['WA', 'WA - Washington'],
  ['CO', 'CO - Colorado'],
  ['MN', 'MN - Minnesota'],
  ['MI', 'MI - Michigan'],
  ['X0', 'X0 - United Kingdom (EDGAR)'],
  ['2M', '2M - Germany (EDGAR)'],
  ['I0', 'I0 - France (EDGAR)'],
  ['M0', 'M0 - Japan (EDGAR)'],
  ['A6', 'A6 - Ontario, Canada'],
  ['Z4', 'Z4 - Canada (Federal)'],
  ['E9', 'E9 - Cayman Islands'],
  ['L2', 'L2 - Ireland'],
  ['N4', 'N4 - Luxembourg'],
  ['V8', 'V8 - Switzerland'],
  ['U0', 'U0 - Singapore'],
  ['K3', 'K3 - Hong Kong']
]);

export function classifyEdgarStateCode(raw) {
  const s = String(raw ?? '').trim().toUpperCase();
  if (!s) return { kind: 'EMPTY', code: '' };
  if (/^US-[A-Z]{2}$/.test(s)) return { kind: 'ISO_US_PREFIX', code: s, suggested: s.slice(3) };
  if (ACTIVE_EDGAR_STATE_CODES.has(s)) return { kind: 'ACTIVE', code: s };
  if (s === UNKNOWN_EDGAR_STATE_CODE) return { kind: 'UNKNOWN_XX', code: s };
  if (OBSOLETE_EDGAR_STATE_CODES.has(s)) return { kind: 'OBSOLETE', code: s };
  return { kind: 'INVALID', code: s };
}
