/** Contoh struktur organisasi. Jabatannya nyata, nama sengaja "xx" dan fotonya siluet sampai kepengurusan baru mengirim datanya. */
export interface Pengurus { id: string; jabatan: string; nama: string; anak?: Pengurus[]; /** Garis putus-putus dari orang di sebelahnya. */ samping?: string }

export const KETUA: Pengurus = { id: 'kahim', jabatan: 'Chairman', nama: 'xx' };

export const PIMPINAN: Pengurus[] = [
  { id: 'sekjen', jabatan: 'Secretary General', nama: 'xx', anak: [
    { id: 'sek1', jabatan: '1st Secretary', nama: 'xx' },
    { id: 'sek2', jabatan: '2nd Secretary', nama: 'xx', samping: 'sek1' },
    { id: 'ben1', jabatan: '1st Treasurer', nama: 'xx' },
    { id: 'ben2', jabatan: '2nd Treasurer', nama: 'xx', samping: 'ben1' },
  ] },
  { id: 'yb', jabatan: 'Bureau of Yudha Bumi', nama: 'xx', anak: [
    { id: 'kreatif', jabatan: 'Creative Production', nama: 'xx' },
    { id: 'media', jabatan: 'Media & Marketing', nama: 'xx' },
  ] },
  { id: 'senator', jabatan: 'Senator', nama: 'xx' },
];

export const DEPARTEMEN: Pengurus[] = [
  { id: 'org', jabatan: 'Organizational Development', nama: 'xx', anak: [
    { id: 'pab', jabatan: 'Member Development', nama: 'xx' },
    { id: 'psda', jabatan: 'Member Resources Development', nama: 'xx' },
    { id: 'msda', jabatan: 'Member Resources Management', nama: 'xx' },
  ] },
  { id: 'internal', jabatan: 'Internal Affairs', nama: 'xx', anak: [
    { id: 'ir', jabatan: 'Internal Relations', nama: 'xx' },
    { id: 'kesra', jabatan: 'Member Welfare', nama: 'xx' },
    { id: 'pmb', jabatan: 'Talent & Interest', nama: 'xx' },
  ] },
  { id: 'prof', jabatan: 'Professional Development', nama: 'xx', anak: [
    { id: 'kaprop', jabatan: 'Research & Advocacy', nama: 'xx' },
    { id: 'dpkk', jabatan: 'Career & Professional Education', nama: 'xx' },
    { id: 'dkk', jabatan: 'Competition & Innovation', nama: 'xx' },
  ] },
  { id: 'ekst', jabatan: 'External Affairs', nama: 'xx', anak: [
    { id: 'intra', jabatan: 'Intra-Campus Relations', nama: 'xx' },
    { id: 'ekstra', jabatan: 'Extra-Campus Relations', nama: 'xx' },
  ] },
];

export const TIM: Pengurus[] = [
  { id: 'usaha', jabatan: 'Entrepreneurship Team', nama: 'xx' },
  { id: 'sosmas', jabatan: 'Social & Community Team', nama: 'xx' },
  { id: 'osd', jabatan: 'Orkes Semi-Dangdut Team', nama: 'xx' },
];
