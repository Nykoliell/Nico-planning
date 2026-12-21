// First-run data: Nico's week, catalog, shifts and settings.
export const CATS = {
  fede: { n: 'Fede', c: '#FFD43B', k: 'FE' },
  musica: { n: 'Musica', c: '#FF8A5B', k: 'MU' },
  chiesa: { n: 'Chiesa', c: '#7DB3FF', k: 'CH' },
  relazioni: { n: 'Relazioni', c: '#FF9ACB', k: 'RE' },
  scuola: { n: 'Scuola', c: '#B8BBC2', k: 'SC' },
  libera: { n: 'Libera', c: '#9BE7C4', k: 'LI' }
};

const A = (id, name, cat, dur, remind, extra = {}) => ({ kind: 'act', id: 'act:' + id, data: { name, cat, dur, remind, ...extra } });
export const ACTS = [
  A('devo', 'Devozionale', 'fede', 30, 10, { goalWeek: 7, bible: true, note: 'Parola e preghiera' }),
  A('batteria', 'Batteria', 'musica', 45, 10, { goalWeek: 4 }),
  A('piano', 'Pianoforte', 'musica', 30, 10, { goalWeek: 3 }),
  A('conservatorio', 'Conservatorio', 'musica', 270, 30),
  A('percussioni', 'Percussioni a scuola', 'musica', 120, 15),
  A('prove', 'Prove in chiesa', 'chiesa', 120, 30),
  A('riunione', 'Riunione', 'chiesa', 120, 30),
  A('riunioneragazzi', 'Riunione con i ragazzi', 'chiesa', 90, 30, { gp: true }),
  A('worship', 'Worship service', 'chiesa', 120, 45),
  A('sefora', 'Tempo con Sefora', 'relazioni', 165, 15),
  A('videosefora', 'Videochiamata con Sefora', 'relazioni', 60, 5),
  A('persone', 'Scrivi a 2–3 persone', 'relazioni', 15, 0, { people: true }),
  A('ragazzi', 'Scrivi ai ragazzi della riunione', 'relazioni', 20, 0, { goalWeek: 2, note: 'Nel gruppo dei ragazzi e in quello delle mamme' }),
  A('scuola', 'Scuola', 'scuola', 360, null, { school: true }),
  A('studio', 'Studio', 'scuola', 60, 10),
  A('prepara', 'Prepara domani', 'libera', 10, 0, { prep: true })
];

let n = 0;
const S = (act, days, time, when = 'sempre') => ({ kind: 'slot', id: 'slot:' + (++n), data: { act: 'act:' + act, days, time, when } });
export const SLOTS = [
  S('scuola', [1, 2, 3, 4, 5], '08:00', 'scuola'),
  S('conservatorio', [1], '14:00', 'scuola'),
  S('percussioni', [3], '15:30', 'scuola'),
  S('prove', [1], '20:30'),
  S('riunione', [5], '20:45'),
  S('riunioneragazzi', [6], '16:30'),
  S('worship', [0], '10:15'),
  S('devo', [2, 3, 4, 5], '14:45'),
  S('devo', [1], '22:30'),
  S('devo', [6], '09:00'),
  S('devo', [0], '08:00'),
  S('persone', [0, 2, 3, 4, 5, 6], '14:30'),
  S('persone', [1], '18:45'),
  S('batteria', [2, 4, 5], '15:30'),
  S('batteria', [6], '10:30'),
  S('piano', [3], '18:00'),
  S('piano', [5], '19:30'),
  S('piano', [6], '10:00'),
  S('sefora', [2, 4, 5], '16:30'),
  S('videosefora', [1, 3], '19:00'),
  S('ragazzi', [2, 4], '19:15'),
  S('prepara', [0, 1, 2, 3, 4, 5, 6], '23:00')
];

export const SHIFT_KINDS = {
  am: { n: 'Worship A.M.', call: '09:00', w: 'soundcheck' },
  pm: { n: 'Worship P.M.', call: '17:00', w: 'arrivo' },
  gp11: { n: 'GP 11+', call: '09:45', w: 'soundcheck' },
  gp14: { n: 'Grace Party 14+', call: '17:00', w: 'check' },
  gp18: { n: 'Grace Party 18+', call: '19:00', w: 'check' }
};
const H = (date, kind, role, band, wl) => ({ kind: 'shift', id: 'shift:' + date + ':' + kind, data: { date, kind, role, band, wl } });
export const SHIFTS = [
  H('2026-12-19', 'gp18', 'Batteria', 'Band 3', 'WL Cristiana'),
  H('2026-12-20', 'am', 'Batteria', 'Band 5', 'WL Cristiana'),
  H('2026-12-27', 'gp11', 'Pianoforte', '', 'Con Cristiana e Daniele M.'),
  H('2027-01-02', 'gp14', 'Keys', 'Band 1', 'WL Sara D'),
  H('2027-01-03', 'pm', 'Keys', 'Band 5', 'WL Benedetta'),
  H('2027-01-16', 'gp18', 'Batteria', 'Band 3', ''),
  H('2027-01-24', 'am', 'Batteria', 'Band 4', 'WL Federica'),
  H('2027-01-30', 'gp14', 'Keys', 'Band 1', ''),
  H('2027-01-31', 'am', 'Batteria', 'Band 5', ''),
  H('2027-02-07', 'gp11', 'Pianoforte', '', 'Con Sara D. e Daniel D.'),
  H('2027-02-13', 'gp18', 'Batteria', 'Band 3', ''),
  H('2027-02-14', 'pm', 'Keys', 'Band 5', ''),
  H('2027-02-27', 'gp14', 'Keys', 'Band 1', ''),
  H('2027-03-07', 'am', 'Batteria', 'Band 4', '')
];

export const SETTINGS = {
  kind: 'settings', id: 'settings',
  data: {
    prepTime: '23:00',
    bible: { book: 44, ch: 1, perDay: 1 },
    vacations: [{ from: '2026-12-23', to: '2027-01-10', name: 'Vacanze di Natale' }],
    gp: {},
    quietAfter: '23:00'
  }
};

export const SCHOOL_HOURS = {
  1: ['IST', 'TAC', 'IST', 'EDU', 'FIL', 'ART'], 2: ['IST', 'IST', 'ING', 'MAF', 'TMU', 'EDU'],
  3: ['ART', 'IST', 'MAF', 'FIL', 'TAC', 'STM'], 4: ['MAF', 'ING', 'IST', 'STM', 'REL', 'TAC'], 5: ['TMU', 'MAF', 'ING', 'MUI', 'MUI', 'MUI']
};

export const BOOKS = [['Genesi', 50], ['Esodo', 40], ['Levitico', 27], ['Numeri', 36], ['Deuteronomio', 34], ['Giosuè', 24], ['Giudici', 21], ['Rut', 4], ['1 Samuele', 31], ['2 Samuele', 24], ['1 Re', 22], ['2 Re', 25], ['1 Cronache', 29], ['2 Cronache', 36], ['Esdra', 10], ['Neemia', 13], ['Ester', 10], ['Giobbe', 42], ['Salmi', 150], ['Proverbi', 31], ['Ecclesiaste', 12], ['Cantico dei Cantici', 8], ['Isaia', 66], ['Geremia', 52], ['Lamentazioni', 5], ['Ezechiele', 48], ['Daniele', 12], ['Osea', 14], ['Gioele', 3], ['Amos', 9], ['Abdia', 1], ['Giona', 4], ['Michea', 7], ['Naum', 3], ['Abacuc', 3], ['Sofonia', 3], ['Aggeo', 2], ['Zaccaria', 14], ['Malachia', 4], ['Matteo', 28], ['Marco', 16], ['Luca', 24], ['Giovanni', 21], ['Atti', 28], ['Romani', 16], ['1 Corinzi', 16], ['2 Corinzi', 13], ['Galati', 6], ['Efesini', 6], ['Filippesi', 4], ['Colossesi', 4], ['1 Tessalonicesi', 5], ['2 Tessalonicesi', 3], ['1 Timoteo', 6], ['2 Timoteo', 4], ['Tito', 3], ['Filemone', 1], ['Ebrei', 13], ['Giacomo', 5], ['1 Pietro', 5], ['2 Pietro', 3], ['1 Giovanni', 5], ['2 Giovanni', 1], ['3 Giovanni', 1], ['Giuda', 1], ['Apocalisse', 22]];

export const PEOPLE = [{ kind: 'person', id: 'person:sefora', data: { name: 'Sefora', group: 'sefora', note: '', last: null } }];
export const GROUPS = { sefora: 'Sefora', ragazzi: 'Ragazzi della riunione', amici: 'Amici', famiglia: 'Famiglia', chiesa: 'Chiesa' };
export function seedAll() { return [SETTINGS, ...ACTS, ...SLOTS, ...SHIFTS, ...PEOPLE]; }
