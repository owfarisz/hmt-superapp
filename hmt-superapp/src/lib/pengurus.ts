/** Susunan pengurus 2026/2027, disalin dari organogram resmi. NIM sengaja tidak ditampilkan di halaman publik. */
export interface Pengurus { id: string; jabatan: string; nama: string; anak?: Pengurus[]; /** Garis putus-putus dari orang di sebelahnya. */ samping?: string }

export const KABINET = { nama: 'Bara Intelektual', periode: '2026/2027' };

export const KETUA: Pengurus = { id: 'kahim', jabatan: 'Chairman', nama: 'Adelio Gaudiansyah Joesoef' };

export const PIMPINAN: Pengurus[] = [
  { id: 'sekjen', jabatan: 'Secretary General', nama: 'Falih Magna Agali', anak: [
    { id: 'sek1', jabatan: '1st Secretary', nama: 'Nasya Nazafarin Basri' },
    { id: 'sek2', jabatan: '2nd Secretary', nama: 'Maria Evangelica P. P.', samping: 'sek1' },
    { id: 'ben1', jabatan: '1st Treasurer', nama: 'Shabrina Ornella Cinta Dewi' },
    { id: 'ben2', jabatan: '2nd Treasurer', nama: 'Syifa Alqurratuaini Syah', samping: 'ben1' },
  ] },
  { id: 'yb', jabatan: 'Bureau of Yudha Bumi', nama: 'M. Mariota Bayangkara', anak: [
    { id: 'kreatif', jabatan: 'Creative Production', nama: 'Luh Puniayogi Suaryani' },
    { id: 'media', jabatan: 'Media & Marketing', nama: 'Raihan Ahmad Shahab' },
  ] },
  { id: 'senator', jabatan: 'Senator', nama: 'Tegar Romadhon Poluan' },
];

export const DEPARTEMEN: Pengurus[] = [
  { id: 'org', jabatan: 'Organizational Development', nama: 'Alec Adrian', anak: [
    { id: 'pab', jabatan: 'Member Development', nama: 'Ristyo Gyo Atthaya Risto' },
    { id: 'psda', jabatan: 'Member Resources Development', nama: 'Steve Yehezkiel Nathanael D.' },
    { id: 'msda', jabatan: 'Member Resources Management', nama: 'Afina Riedha Dhinnayu' },
  ] },
  { id: 'internal', jabatan: 'Internal Affairs', nama: 'Sandyvo Wisnu Wardana', anak: [
    { id: 'ir', jabatan: 'Internal Relations', nama: 'Muhammad Raditya Sidhi' },
    { id: 'kesra', jabatan: 'Member Welfare', nama: 'Cecilia Maria Tjandra' },
    { id: 'pmb', jabatan: 'Talent & Interest', nama: 'Gideon Christo Junihar' },
  ] },
  { id: 'prof', jabatan: 'Professional Development', nama: 'Naufal Nugroho Raharjo', anak: [
    { id: 'kaprop', jabatan: 'Research & Advocacy', nama: 'Santa Rina Br Sembiring M.' },
    { id: 'dpkk', jabatan: 'Career & Professional Education', nama: 'Raka Raspati Alghifari' },
    { id: 'dkk', jabatan: 'Competition & Innovation', nama: 'Auliya Habibie Dhiyaul Haq' },
  ] },
  { id: 'ekst', jabatan: 'External Affairs', nama: 'Mohamad Kamal Faviano', anak: [
    { id: 'intra', jabatan: 'Intra-Campus Relations', nama: 'Akbar Ramadhani Rahayu' },
    { id: 'ekstra', jabatan: 'Extra-Campus Relations', nama: 'Ananda Marcellino S.' },
  ] },
];

export const TIM: Pengurus[] = [
  { id: 'usaha', jabatan: 'Entrepreneurship Team', nama: 'Rehan Riady Basmala' },
  { id: 'sosmas', jabatan: 'Social & Community Team', nama: 'Raffy Aulia Rahman' },
  { id: 'osd', jabatan: 'Orkes Semi-Dangdut Team', nama: 'Liam Ferdinand Widjaja' },
];
