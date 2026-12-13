import type { Bidang, Perm, RoleAssignment, RoleKey, State, Member } from './types';

export const BIDANG: Bidang[] = [
  { id: 'pimpinan', name: 'Kesekjenan dan Senator', official: 'General Secretariat, Senator' },
  { id: 'pengembangan', name: 'Pengembangan Organisasi', official: 'Department of Organizational Development' },
  { id: 'internal', name: 'Internal', official: 'Department of Internal Affairs' },
  { id: 'keprofesian', name: 'Keprofesian', official: 'Department of Professional Development' },
  { id: 'eksternal', name: 'Eksternal', official: 'Department of External Affairs' },
  { id: 'yb', name: 'Biro Yudha Bumi', official: 'Bureau of Yudha Bumi' },
  { id: 'tim', name: 'Tim khusus', official: 'Entrepreneurship, Social Community, Orkes Semi-Dangdut Team' },
];

export const ROLE_LABEL: Record<RoleKey, string> = {
  magang: 'Magang', staf: 'Staf', kadiv: 'Kadiv', kabid: 'Kabid', ring0: 'Ring 0', kahim: 'Kahim', superadmin: 'Super Admin',
};

export const PERM_LABEL: Record<Perm, string> = {
  'event.manage': 'Mengatur jadwal himpunan', 'academic.manage': 'Mengatur jadwal akademik',
  'attendance.open': 'Membuka dan menutup presensi', 'attendance.review': 'Meninjau foto presensi',
  'document.publish': 'Menerbitkan dokumen wajib baca', 'post.publish': 'Menerbitkan kabar',
  'module.manage': 'Mengisi data divisi', 'kanban.manage': 'Mengatur papan tugas', 'kanban.work': 'Mengerjakan kartu tugas',
  'score.manage': 'Mengisi nilai kinerja', 'values.manage': 'Mengisi nilai diri', 'staff.manage': 'Menambah staf dan magang',
  'member.manage': 'Mengelola akun anggota', 'role.manage': 'Mengatur peran', 'audit.view': 'Melihat log', 'settings.manage': 'Mengubah pengaturan',
};

/** Yang bisa dipegang setiap divisi tanpa pengaturan tambahan. */
const COMMON: Perm[] = ['post.publish', 'module.manage', 'kanban.work'];
/** Kewenangan fungsi yang menempel pada divisi dan bisa dinyalakan Super Admin. */
export const CAPABILITIES: Perm[] = ['event.manage', 'academic.manage', 'attendance.open', 'attendance.review', 'document.publish', 'score.manage', 'values.manage'];

/** Super Admin sengaja tidak punya akses ke nilai orang lain dan foto wajah. */
const SUPER: Perm[] = ['event.manage', 'academic.manage', 'attendance.open', 'document.publish', 'post.publish', 'module.manage', 'kanban.manage', 'kanban.work', 'staff.manage', 'member.manage', 'role.manage', 'audit.view', 'settings.manage'];

export const rolesOf = (s: State, memberId: string): RoleAssignment[] => {
  const period = s.periods.find((p) => p.active)?.id;
  const m = s.members.find((x) => x.id === memberId);
  if (!m || m.status !== 'aktif') return [];
  return s.assignments.filter((a) => a.memberId === memberId && !a.revokedAt && a.periodId === period);
};
export const divisionsOf = (s: State, memberId: string) =>
  rolesOf(s, memberId).flatMap((a) => (a.divisionId ? [a.divisionId] : []));
export const isSuper = (s: State, id: string) => rolesOf(s, id).some((a) => a.role === 'superadmin');
export const isLeader = (s: State, id: string) => rolesOf(s, id).some((a) => a.role === 'kahim' || a.role === 'ring0');
export const kabidOf = (s: State, id: string) => rolesOf(s, id).filter((a) => a.role === 'kabid').map((a) => a.bidang!);

function grants(s: State, a: RoleAssignment): Perm[] {
  if (!a.divisionId || !['magang', 'staf', 'kadiv'].includes(a.role)) return [];
  const caps = s.divisions.find((d) => d.id === a.divisionId)?.capabilities ?? [];
  const base = [...COMMON, ...caps, ...(a.role === 'kadiv' ? (['kanban.manage', 'staff.manage'] as Perm[]) : [])];
  return base.filter((p) => !a.denied?.includes(p));
}

/** Satu-satunya pintu izin. Ditolak secara default. divisionId kosong = "di divisi mana pun". */
export function can(s: State, memberId: string | undefined, perm: Perm, divisionId?: string): boolean {
  if (!memberId) return false;
  return rolesOf(s, memberId).some((a) =>
    a.role === 'superadmin' ? SUPER.includes(perm)
      : grants(s, a).includes(perm) && (!divisionId || a.divisionId === divisionId || CAPABILITIES.includes(perm) && perm !== 'document.publish'),
  );
}
export const manageable = (s: State, memberId: string, perm: Perm) => s.divisions.filter((d) => can(s, memberId, perm, d.id));

export function canSeeScore(s: State, viewer: string, target: string) {
  if (viewer === target) return true;
  if (can(s, viewer, 'score.manage')) return true;
  const bidang = kabidOf(s, viewer);
  return divisionsOf(s, target).some((id) => bidang.includes(s.divisions.find((d) => d.id === id)!.bidang));
}
export const canSeeRecap = (s: State, viewer: string) => isLeader(s, viewer) || can(s, viewer, 'score.manage') || kabidOf(s, viewer).length > 0;
export const canSeeValues = (s: State, viewer: string, target: string) => viewer === target || can(s, viewer, 'values.manage');
export const canSeePhoto = (s: State, viewer: string, owner: string) => viewer === owner || can(s, viewer, 'attendance.review');
export const canSeeConfirmations = (s: State, viewer: string) =>
  can(s, viewer, 'event.manage') || can(s, viewer, 'attendance.open') || isLeader(s, viewer) || kabidOf(s, viewer).length > 0;

export const isOfficer = (s: State, id: string) => rolesOf(s, id).length > 0;

export function roleTitle(s: State, memberId: string): string {
  const rs = rolesOf(s, memberId);
  if (!rs.length) return 'Non-pengurus';
  return rs.map((a) => {
    if (a.divisionId) return `${ROLE_LABEL[a.role]} ${s.divisions.find((d) => d.id === a.divisionId)?.name ?? ''}`.trim();
    if (a.bidang) return `${ROLE_LABEL[a.role]} ${BIDANG.find((b) => b.id === a.bidang)?.name ?? ''}`;
    return ROLE_LABEL[a.role];
  }).join(', ');
}

/** Pihak yang diberi tahu saat anggota mengajukan izin: Kadiv, Kabid, ring 0, dan Kahim. */
export function leaveAudience(s: State, m: Member): string[] {
  const divs = divisionsOf(s, m.id);
  const bidang = divs.map((id) => s.divisions.find((d) => d.id === id)?.bidang);
  const out = new Set<string>();
  const period = s.periods.find((p) => p.active)?.id;
  for (const a of s.assignments) {
    if (a.revokedAt || a.periodId !== period || a.memberId === m.id) continue;
    if (a.role === 'kahim' || a.role === 'ring0') out.add(a.memberId);
    if (a.role === 'kadiv' && a.divisionId && divs.includes(a.divisionId)) out.add(a.memberId);
    if (a.role === 'kabid' && bidang.includes(a.bidang)) out.add(a.memberId);
  }
  return [...out];
}
