export type Id = string;
export type Kelas = 'K1' | 'K2';

export interface Member {
  id: Id; nim: string; name: string; angkatan: number; kelas: Kelas; email: string;
  status: 'aktif' | 'nonaktif'; birth: string; phone: string; address: string; bio: string;
  visibility: Record<VisibleField, boolean>;
}
export type VisibleField = 'nim' | 'birth' | 'phone' | 'address' | 'email';

export type RoleKey = 'magang' | 'staf' | 'kadiv' | 'kabid' | 'ring0' | 'kahim' | 'superadmin';
export type BidangId = 'pimpinan' | 'pengembangan' | 'internal' | 'keprofesian' | 'eksternal' | 'tim' | 'yb';
export interface Bidang { id: BidangId; name: string; official: string }
export interface Division { id: Id; name: string; full: string; bidang: BidangId; about: string; capabilities: Perm[] }

export type Perm =
  | 'event.manage' | 'academic.manage' | 'attendance.open' | 'attendance.review'
  | 'document.publish' | 'post.publish' | 'module.manage' | 'kanban.manage' | 'kanban.work'
  | 'score.manage' | 'values.manage' | 'staff.manage'
  | 'member.manage' | 'role.manage' | 'audit.view' | 'settings.manage';

export interface Period { id: Id; name: string; active: boolean }
export interface RoleAssignment {
  id: Id; memberId: Id; role: RoleKey; divisionId?: Id; bidang?: BidangId; periodId: Id;
  grantedBy: Id; grantedAt: string; revokedAt?: string; denied?: Perm[];
}

export type EventSource = 'himpunan' | 'kuliah' | 'ujian' | 'tugas';
export type EventKind = 'kuorum' | 'nonkuorum' | 'rapat';
export interface Target { angkatan: number[]; kelas?: Kelas; divisionId?: Id }
export interface RecurException { date: string; action: 'libur' | 'pindah'; start?: string; end?: string; location?: string; note?: string }
export interface HEvent {
  id: Id; source: EventSource; title: string; divisionId: Id; start: string; end: string;
  location: string; link?: string; description: string; kind?: EventKind; target: Target;
  confirm?: { opensAt: string; closesAt: string };
  photoRequired?: boolean; geo?: Geo; courseId?: Id;
  weekly?: { until: string; exceptions: RecurException[] };
}
export interface Geo { label: string; lat: number; lng: number; radius: number }
export interface PersonalEvent { id: Id; memberId: Id; title: string; start: string; end: string; location: string; /** Penanda bahwa jadwal ini disalin dari Google Calendar. */ gcal?: string; allDay?: boolean }
export interface Todo { id: Id; memberId: Id; title: string; due?: string; doneAt?: string }

export interface Confirmation { id: Id; eventId: Id; memberId: Id; answer: 'hadir' | 'izin'; at: string }
export interface Leave {
  id: Id; eventId: Id; memberId: Id; reason: string; proof: string;
  status: 'menunggu' | 'diterima' | 'ditolak'; reviewedBy?: Id; note?: string; at: string;
}
export interface Session {
  id: Id; eventId: Id; openedAt: string; closedAt?: string; openedBy: Id;
  photoRequired: boolean; geo?: Geo; code?: string;
}
export type AttStatus = 'hadir' | 'ditinjau' | 'ditolak';
export interface AttRecord {
  id: Id; sessionId: Id; memberId: Id; status: AttStatus; method: 'tombol' | 'foto' | 'manual'; at: string;
  distance?: number; accuracy?: number; face?: FaceOutcome; /** Kemiripan kosinus dengan pola terdaftar. */ skor?: number; photo?: string; photoUntil?: string; note?: string;
  corrections: { from: AttStatus | 'kosong'; to: AttStatus; by: Id; at: string; reason: string }[];
}
export type FaceOutcome = 'cocok' | 'ragu' | 'tidak';
export interface Consent { id: Id; memberId: Id; purpose: 'wajah' | 'privasi'; version: string; givenAt: string; withdrawnAt?: string }
export interface FaceTemplate { memberId: Id; enrolledAt: string; /** Pola wajah 128 angka (SFace). Kosong untuk wajah contoh. */ pola?: number[] }

export interface DocVersion {
  id: Id; no: number; pages: string[][]; fileName: string; publishedAt: string; changeNote: string;
  n: number; threshold: number; by: Id;
}
export interface Doc { id: Id; divisionId: Id; title: string; summary: string; mandatory: boolean; versions: DocVersion[]; archivedAt?: string }
export interface Receipt { versionId: Id; memberId: Id; seen: number[]; doneAt?: string; revisionOk?: boolean; startedAt: string }
export interface Comment {
  id: Id; versionId: Id; page: number; line: number; quote: string; memberId: Id; body: string; at: string;
  parentId?: Id; resolvedBy?: Id;
}
export interface Koprik {
  id: Id; documentId: Id; versionId: Id; iteration: number; start: string; link: string;
  status: 'dijadwalkan' | 'berlangsung' | 'selesai'; override?: { by: Id; reason: string };
  result?: 'revisi' | 'lanjut'; notes?: string;
}
export interface Ratification {
  id: Id; eventId: Id; items: { documentId: Id; versionId: Id; result?: 'sah' | 'ditunda' }[];
  present?: number; total?: number; at?: string; by?: Id;
}

export interface Opinion { id: Id; eventId: Id; memberId: Id; count: number; by: Id; at: string }
export type Metric = 'hadir' | 'pendapat';
export interface Adjustment { id: Id; eventId: Id; memberId: Id; metric: Metric; old: number; value: number; reason: string; by: Id; at: string }
export interface Objection {
  id: Id; memberId: Id; eventId: Id; metric: Metric; message: string; at: string;
  status: 'menunggu' | 'diterima' | 'ditolak'; response?: string; by?: Id;
}
export interface ValueScore { id: Id; memberId: Id; month: string; scores: Record<string, number>; note: string; by: Id }
export interface ScoreSettings {
  weights: Record<Metric, Record<EventKind, number>>; minimum: number; showMinimum: boolean;
}

export type CardStatus = 'unassigned' | 'assigned' | 'ongoing' | 'review' | 'done';
export interface Card {
  id: Id; divisionId: Id; title: string; description: string; status: CardStatus; assigneeId?: Id; due?: string;
  links: string[]; revisions: number; createdAt: string; doneAt?: string; requestId?: Id;
  history: { at: string; by: Id; from?: CardStatus; to: CardStatus; note?: string }[];
}
export interface DesignRequest {
  id: Id; memberId: Id; divisionId: Id; format: string; title: string; size: string; copy: string;
  references: string; deadline: string; cardId: Id; at: string;
}

export type PostCategory = 'kabar' | 'kajian' | 'kegiatan' | 'lomba' | 'olahraga' | 'sosial' | 'video' | 'konser' | 'internalisasi';
export interface Post {
  id: Id; divisionId: Id; category: PostCategory; title: string; body: string; links: { label: string; url: string }[];
  public: boolean; publishAt: string; by: Id; angkatan: number[]; pinned?: boolean;
  rsvp?: { quota: number; deadline: string }; when?: string; where?: string;
  image?: string; /** Nama pemilik foto. */ credit?: string; /** Terjadwal dan belum dikabarkan ke anggota. */ pending?: boolean;
}
export interface PostComment { id: Id; postId: Id; memberId: Id; body: string; at: string }
export interface Rsvp { postId: Id; memberId: Id; at: string }

export interface Course { id: Id; code: string; name: string; angkatan: number }
export interface Tutorial { id: Id; courseId: Id; title: string; tutor: string; start: string; zoom: string; youtube: string; drive: string }
export interface Scholarship { id: Id; title: string; provider: string; deadline: string; description: string; url: string }
export interface PinnedLink { id: Id; divisionId: Id; label: string; description: string; url: string }
export interface Inventory { id: Id; name: string; total: number; available: number; note: string }
export interface News { id: Id; title: string; source: string; url: string; at: string }
export interface Indicator { id: Id; name: string; unit: string; values: { at: string; value: number }[]; note: string }
export interface Track { id: Id; angkatan: number; software: string; about: string; modules: { id: Id; title: string; month: string; drive: string }[] }
export interface TrackChoice { memberId: Id; trackId: Id; at: string }
export interface ModuleWork { id: Id; memberId: Id; trackId: Id; moduleId: Id; link: string; status: 'dikumpulkan' | 'diterima' | 'revisi'; note?: string; at: string }
export interface Expert { id: Id; name: string; angkatan: number; categories: string; skills: string; portfolio: string; contact: string; consent: boolean }
export interface LombaRef { id: Id; title: string; category: string; description: string; url: string }
export interface Sop { id: Id; divisionId: Id; title: string; body: string; updatedAt: string }
export interface Alumni { id: Id; name: string; angkatan: number; institution: string; role: string; story: string; message: string; consent: boolean; public: boolean }
export interface CatalogItem { id: Id; name: string; price: number; variants: string; description: string; color: string; public: boolean; preorder: string; image?: string }
export interface Campaign { id: Id; title: string; description: string; target: number; unit: string; deadline: string; public: boolean; contact: string; image?: string; entries: { id: Id; at: string; amount: number; note: string }[] }
export interface Practice { id: Id; title: string; start: string; location: string; note: string }
export interface Magazine { id: Id; title: string; year: string; about: string; url: string; public: boolean }
export interface Aspiration { id: Id; period: string; type: 'bulanan' | 'isu'; issue?: string; memberId?: Id; body: string; status: 'masuk' | 'dibahas' | 'ditindaklanjuti'; response?: string; date: string }
export interface SenatorAgenda { id: Id; title: string; date: string; representative: string; result: string }
export interface Finance { id: Id; month: string; opening: number; income: { label: string; amount: number }[]; expense: { label: string; amount: number }[]; note: string }
export interface Award { id: Id; kind: 'best-staff' | 'paling-hmt' | 'keseimbangan' | 'lomba'; month: string; memberId: Id; note: string }
export interface Wish { id: Id; memberId: Id; from: Id; body: string; at: string }

export interface Notif { id: Id; to: 'all' | Id[]; title: string; body: string; href: string; at: string; readBy: Id[] }
export interface Audit { id: Id; at: string; by: Id | 'sistem'; action: string; object: string; before?: string; after?: string; reason?: string }

/** Pop-up yang muncul saat anggota membuka Home. Diisi Biro Yudha Bumi, mati secara bawaan. */
export interface Popup { on: boolean; title: string; body: string; image?: string; url?: string; label?: string; at: string }
export type ContactKey = 'kesra' | 'pmb' | 'bu';
export interface Settings {
  score: ScoreSettings; minReadSeconds: number; photoDays: number;
  contacts: { key: ContactKey; label: string; phone: string }[]; /** Lokasi yang bisa dipilih untuk presensi foto. */ places: Geo[];
}

export interface State {
  version: number; seededOn: string;
  members: Member[]; divisions: Division[]; periods: Period[]; assignments: RoleAssignment[];
  events: HEvent[]; personal: PersonalEvent[]; todos: Todo[]; taskDone: { eventId: Id; memberId: Id; at: string }[];
  confirmations: Confirmation[]; leaves: Leave[]; sessions: Session[]; records: AttRecord[];
  gcal: Record<Id, { at: string; jumlah: number }>;
  consents: Consent[]; faces: FaceTemplate[];
  docs: Doc[]; receipts: Receipt[]; comments: Comment[]; kopriks: Koprik[]; ratifications: Ratification[];
  opinions: Opinion[]; adjustments: Adjustment[]; objections: Objection[]; values: ValueScore[];
  cards: Card[]; requests: DesignRequest[];
  posts: Post[]; postComments: PostComment[]; rsvps: Rsvp[];
  courses: Course[]; tutorials: Tutorial[]; scholarships: Scholarship[]; pinned: PinnedLink[];
  inventory: Inventory[]; news: News[]; indicators: Indicator[];
  tracks: Track[]; trackChoices: TrackChoice[]; moduleWorks: ModuleWork[];
  experts: Expert[]; lombaRefs: LombaRef[]; sops: Sop[]; alumni: Alumni[]; catalog: CatalogItem[]; campaigns: Campaign[];
  practices: Practice[]; magazines: Magazine[]; aspirations: Aspiration[]; aspirationDone: Record<string, Id[]>;
  senatorAgendas: SenatorAgenda[]; finances: Finance[]; awards: Award[]; wishes: Wish[];
  notifs: Notif[]; audits: Audit[]; settings: Settings; popup: Popup;
}
