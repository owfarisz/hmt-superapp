import { expect, test, type Page } from '@playwright/test';

const errors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => { const list: string[] = []; errors.set(page, list); page.on('pageerror', (e) => list.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/404|^INFO:/.test(m.text())) list.push(m.text()); }); });
test.afterEach(({ page }) => { expect(errors.get(page), 'tidak boleh ada error di konsol').toEqual([]); });

/** Masuk lewat tombol demo, lalu tutup persetujuan privasi dan pop-up indikator. */
async function masuk(page: Page, kelompok: string, nama: string) {
  await page.goto('/app/masuk');
  await page.locator('section', { has: page.getByRole('heading', { name: kelompok, exact: true }) }).getByRole('button', { name: nama }).first().click();
  await page.getByRole('button', { name: 'Saya mengerti' }).click();
  const tutup = page.getByRole('dialog').getByRole('button', { name: 'Tutup' }).last();
  await tutup.click({ timeout: 4000 }).catch(() => {});
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
async function gantiAkun(page: Page, kelompok: string, nama: string) { await page.evaluate(() => sessionStorage.removeItem('hmt-demo-akun')); await masuk(page, kelompok, nama); }
const toast = (page: Page, teks: string | RegExp) => expect(page.locator('[aria-live=polite]')).toContainText(teks);
async function bacaSampaiHabis(page: Page) {
  for (const b of await page.locator('section[aria-label^="Halaman "]').all()) { await b.locator('> div').last().scrollIntoViewIfNeeded(); await page.waitForTimeout(650); }
}

test('tamu membuka halaman publik @hp', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Himpunan Mahasiswa Tambang ITB');
  for (const p of ['/kabar', '/alumni', '/katalog', '/privasi']) { await page.goto(p); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); }
  await page.goto('/kabar'); await expect(page.getByText('Daftar latihan futsal')).toHaveCount(0);
  const r = await page.goto('/halaman-asal'); expect(r!.status()).toBe(404);
});

test('tanpa login diarahkan ke pilihan akun, lalu kembali ke alamat semula', async ({ page }) => {
  await page.goto('/app/rapor'); await expect(page).toHaveURL(/\/app\/masuk/);
  await page.getByRole('button', { name: /Nadia/ }).first().click();
  await expect(page).toHaveURL(/\/app\/rapor/);
});

test('anggota mengonfirmasi hadir, mengubahnya menjadi izin, dan Sekjen melihatnya @hp', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Raka');
  await page.getByRole('link', { name: /Konfirmasi Forum massa/ }).click();
  await page.getByRole('button', { name: 'Hadir', exact: true }).click();
  await expect(page.getByText(/hadir/i).first()).toBeVisible();
  await page.getByRole('button', { name: /izin/i }).first().click();
  const d = page.getByRole('dialog'); if (await d.count()) { await d.getByRole('textbox').first().fill('Praktikum lapangan sampai malam'); await d.getByRole('button', { name: /kirim|ajukan|simpan/i }).click(); }
  await expect(d).toHaveCount(0);
  await gantiAkun(page, 'Sekjen', 'Yoga');
  await page.goto('/app/kelola/kehadiran'); await page.getByRole('link', { name: /Forum massa/ }).click();
  await page.getByRole('tab', { name: /Izin/ }).click();
  await expect(page.getByText('Praktikum lapangan sampai malam')).toBeVisible();
});

test('pembaca ke-71 membuka koprik, dan layar PAB berubah sendiri', async ({ context, page }) => {
  await masuk(page, 'PAB', 'Intan'); await page.goto('/app/kelola/dokumen');
  await expect(page.getByRole('button', { name: 'Mulai tanpa ambang' })).toBeVisible();
  const raka = await context.newPage(); await masuk(raka, 'Non-pengurus', 'Raka');
  await raka.getByRole('link', { name: /Baca Grand Design/ }).click();
  await expect(raka.getByRole('button', { name: 'Sudah baca' })).toBeDisabled();
  await bacaSampaiHabis(raka);
  await raka.getByRole('checkbox', { name: /Sudah paham revisi/ }).check();
  await raka.getByRole('button', { name: 'Sudah baca' }).click(); await toast(raka, 'tanda bacamu tercatat');
  await expect(raka.getByText(/Ambang 71 dari 140/)).toBeVisible();
  // Jendela PAB tidak dimuat ulang.
  await page.getByRole('button', { name: 'Mulai koprik', exact: true }).click(); await toast(page, 'Koprik dimulai');
  await page.getByRole('button', { name: 'Tutup koprik' }).click(); await page.getByRole('dialog').getByLabel('Catatan hasil').fill('Disepakati tanpa perubahan.');
  await page.getByRole('button', { name: 'Simpan hasil' }).click(); await toast(page, 'Hasil koprik disimpan');
});

test('komentar per baris dan balasannya', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Nadia'); await page.goto('/app/hmt/dokumen/doc-gdk');
  await page.getByRole('button', { name: /Baris 4: Tahap ketiga/ }).click();
  await page.getByLabel('Komentar untuk baris ini').fill('Apakah enam minggu tidak bentrok dengan UTS?'); await page.getByRole('button', { name: 'Kirim' }).click();
  await expect(page.getByRole('dialog')).toContainText('bentrok dengan UTS');
});

test('PAB meng-upload revisi dari PDF asli', async ({ page, browser }) => {
  const maker = await (await browser.newContext()).newPage(); await maker.setContent('<h1>Grand Design Kaderisasi 2027</h1><p>Tahap kedua adalah pembekalan, berlangsung selama lima minggu.</p><div style="break-before:page"></div><p>Halaman kedua dari dokumen uji.</p>');
  const pdf = await maker.pdf({ format: 'A4' }); await maker.close();
  await masuk(page, 'PAB', 'Intan'); await page.goto('/app/kelola/dokumen');
  await page.getByRole('button', { name: 'Upload revisi' }).first().click();
  await page.locator('#pdf').setInputFiles({ name: 'GDK-2027-v3.pdf', mimeType: 'application/pdf', buffer: pdf });
  await expect(page.getByRole('dialog')).toContainText('2 halaman');
  await page.getByLabel('Ringkasan perubahan').fill('Pembekalan menjadi lima minggu.'); await page.getByRole('button', { name: 'Terbitkan' }).click();
  await toast(page, 'Dokumen terbit'); await page.goto('/app/hmt/dokumen/doc-gdk');
  await expect(page.getByText('Versi 3 (terbaru)')).toBeAttached(); await expect(page.getByText('lima minggu').first()).toBeVisible();
});

test('presensi foto: daftar wajah, foto, lalu hasil @hp', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Raka'); await page.getByRole('link', { name: /Pengesahan pedoman.*Isi presensi/ }).click();
  await page.getByRole('link', { name: 'Daftarkan di Profil' }).click(); await expect(page).toHaveURL(/\/app\/profil/);
  await page.getByRole('checkbox').check(); await page.getByRole('button', { name: 'Setuju dan lanjut' }).click();
  // Kamera palsu Chrome tidak berisi wajah, jadi pembaca wajah harus bilang begitu, bukan meloloskannya.
  await expect(page.getByText('Wajah belum terlihat')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Pakai wajah contoh' }).click(); await toast(page, 'Wajah contoh terdaftar'); await expect(page).toHaveURL(/\/app\/presensi/);
  await page.getByRole('button', { name: 'Ambil foto' }).click(); await page.getByRole('button', { name: 'Kirim presensi' }).click();
  await expect(page.getByRole('heading', { name: 'Kamu tercatat hadir' })).toBeVisible();
});

test('foto yang meragukan ditinjau petugas, bukan ditolak otomatis', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Nadia'); await page.getByRole('link', { name: /Pengesahan pedoman.*Isi presensi/ }).click();
  await page.getByRole('button', { name: 'Ambil foto' }).click(); await page.getByRole('radio', { name: 'Kurang jelas' }).click(); await page.getByRole('button', { name: 'Kirim presensi' }).click();
  await expect(page.getByRole('heading', { name: 'Menunggu tinjauan petugas' })).toBeVisible();
  await gantiAkun(page, 'Sekjen', 'Galih'); await page.goto('/app/kelola/presensi'); await page.getByRole('link', { name: /Pengesahan pedoman/ }).first().click();
  const kartu = page.locator('li, article, section', { hasText: 'Nadia Permata' }).last(); await kartu.getByRole('button', { name: 'Buka foto' }).click();
  await expect(page.getByRole('img', { name: /Nadia/ })).toBeVisible();
  await page.locator('li, article, section', { hasText: 'Nadia Permata' }).last().getByRole('button', { name: 'Terima' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click(); await toast(page, 'Presensi diperbarui');
  await page.getByRole('tab', { name: /Hadir/ }).click(); await page.getByPlaceholder(/Cari nama/).fill('Nadia Permata'); await expect(page.getByText('Nadia Permata').first()).toBeVisible();
});

test('presensi biasa cukup satu ketukan @hp', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Sekar'); await page.getByRole('link', { name: /Briefing kontingen.*Isi presensi/ }).click();
  await page.getByRole('button', { name: 'Saya hadir' }).click(); await expect(page.getByRole('heading', { name: 'Kamu tercatat hadir' })).toBeVisible();
});

test('organogram: orangnya timbul dan jalurnya menyala saat disorot', async ({ page }) => {
  await page.goto('/'); const b = page.locator('#bagan'); await b.scrollIntoViewIfNeeded(); await expect(b.locator('.orang')).toHaveCount(28);
  await page.locator('.orang[data-id=dkk] .bingkai').hover(); await expect(page.locator('.orang[data-id=dkk]')).toHaveClass(/naik/); await expect(page.locator('.orang.jalur')).toHaveCount(2); await expect(b.locator('path.nyala')).toHaveCount(2);
  expect(await b.locator('img').evaluateAll(async (xs) => { for (const x of xs as HTMLImageElement[]) { x.loading = 'eager'; await x.decode(); } return (xs as HTMLImageElement[]).filter((x) => !x.naturalWidth).length; })).toBe(0);
});

test('jadwal bulan dan salinan Google Calendar @hp', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Raka'); await page.goto('/app/jadwal'); await page.getByRole('radio', { name: 'Bulan' }).click(); await expect(page).toHaveURL(/tampil=bulan/);
  const t = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10).replaceAll('-', ''); const ics = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:les', `DTSTART;TZID=Asia/Jakarta:${t}T200000`, `DTEND;TZID=Asia/Jakarta:${t}T210000`, 'SUMMARY:Les gitar dari Google', 'END:VEVENT', 'BEGIN:VEVENT', 'UID:libur', `DTSTART;VALUE=DATE:${t}`, 'SUMMARY:Hari bebas gawai', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  for (const _ of [1, 2]) { await page.getByRole('button', { name: 'Sync Google Calendar' }).click(); await page.locator('input[type=file]').setInputFiles({ name: 'kalender.ics', mimeType: 'text/calendar', buffer: Buffer.from(ics) }); await page.getByRole('button', { name: 'Salin 2 jadwal' }).click(); await toast(page, '2 jadwal disalin'); await expect(page.getByRole('dialog')).toHaveCount(0); }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('hmt-demo')!).personal.filter((x: { gcal?: string }) => x.gcal).length), 'upload dua kali tidak menggandakan').toBe(2);
  await expect(page.getByRole('listitem').filter({ hasText: 'Les gitar dari Google' }).first()).toBeVisible(); await expect(page.getByText('Sehari penuh').first()).toBeVisible();
  await page.getByRole('button', { name: 'Sync Google Calendar' }).click(); await page.getByRole('button', { name: 'Hapus jadwal Google' }).click(); await expect(page.getByText('Les gitar dari Google')).toHaveCount(0);
});

test('"Perlu kamu isi" menampilkan tiga, lalu semuanya', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Raka'); const p = page.locator('section', { has: page.getByRole('heading', { name: 'Perlu kamu isi' }) }); await expect(p.getByRole('listitem')).toHaveCount(3);
  await p.getByRole('button', { name: /Lihat \d+ lagi/ }).click(); expect(await p.getByRole('listitem').count()).toBeGreaterThan(3); await expect(p.getByText('Daftarkan wajah untuk presensi')).toBeVisible();
});

test('profil dibuka dari kiri bawah', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Raka'); await expect(page.getByRole('navigation', { name: 'Menu utama' }).first().getByRole('link', { name: 'Profil' })).toHaveCount(0);
  const l = page.locator('aside').getByRole('link', { name: /Raka.*Profil/ }); expect((await l.boundingBox())!.y).toBeGreaterThan(600); await l.click(); await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
});

test('daftar ikut kegiatan mengurangi kursi', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Raka'); await page.getByRole('button', { name: /Daftar latihan futsal/ }).click(); const d = page.getByRole('dialog');
  await expect(d.getByText('21 dari 24')).toBeVisible(); await expect(d.getByRole('list', { name: 'Peserta' }).getByRole('listitem')).toHaveCount(6); await d.getByRole('button', { name: 'Daftar ikut' }).click();
  await expect(d.getByText('22 dari 24')).toBeVisible(); await expect(d.getByText(/\(kamu\)/)).toBeVisible(); await d.getByRole('button', { name: 'Batal ikut' }).click(); await expect(d.getByText('21 dari 24')).toBeVisible();
});

test('kartu Kanban digeser, lalu dikembalikan dengan catatan revisi', async ({ page }) => {
  await masuk(page, 'Biro Yudha Bumi', 'Dewi'); await page.goto('/app/papan/yb');
  const kolom = (n: string) => page.getByRole('region', { name: n, exact: true }); const kartu = page.getByRole('button', { name: /Sampul Mineria/ });
  const a = (await kartu.boundingBox())!, b = (await kolom('Review').boundingBox())!;
  await page.mouse.move(a.x + 40, a.y + 20); await page.mouse.down(); await page.mouse.move(a.x + 60, a.y + 24, { steps: 4 }); await page.mouse.move(b.x + b.width / 2, b.y + 90, { steps: 12 }); await page.mouse.up();
  await expect(kolom('Review').getByText('Sampul Mineria edisi tahunan')).toBeVisible();
  await page.waitForTimeout(300); await kartu.click(); await page.getByRole('dialog').getByLabel('Status').selectOption('ongoing'); await page.getByLabel('Catatan revisi').fill('Logo masih terlalu kecil.'); await page.getByRole('button', { name: 'Kembalikan', exact: true }).click();
  await toast(page, 'dikembalikan dengan catatan');
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('hmt-demo')!).cards as { title: string; status: string; revisions: number }[]).find((c) => c.title.startsWith('Sampul Mineria')))).toMatchObject({ status: 'ongoing', revisions: 1 });
});

test('permintaan desain menjadi kartu di papan Yudha Bumi', async ({ page }) => {
  await masuk(page, 'Divisi lain', 'OSD'); await page.goto('/app/desain'); await page.getByRole('button', { name: 'Minta desain' }).click();
  const d = page.getByRole('dialog'); await d.getByLabel('Judul').fill('Poster konser akhir tahun'); for (const x of ['Ukuran', /Teks/]) { const f = d.getByLabel(x).first(); if (await f.count()) await f.fill('A3, teks final terlampir'); }
  await d.getByRole('button', { name: 'Kirim permintaan' }).click(); await toast(page, 'Permintaan terkirim');
  await gantiAkun(page, 'Biro Yudha Bumi', 'Dewi'); await page.goto('/app/papan/yb'); await expect(page.getByRole('region', { name: 'Unassigned' }).getByText('Poster konser akhir tahun')).toBeVisible();
});

test('halaman pengurus tertutup untuk anggota biasa', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Raka'); await expect(page.getByRole('link', { name: 'Kelola', exact: true })).toHaveCount(0);
  for (const p of ['agenda', 'presensi', 'dokumen', 'kinerja', 'nilai', 'akun', 'sistem', 'data/finances']) { await page.goto(`/app/kelola/${p}`); await expect(page.locator('main')).toContainText(/tidak|belum|bukan/i); await expect(page.locator('main').getByRole('button')).toHaveCount(0); await expect(page.locator('main').getByRole('table')).toHaveCount(0); }
});

test('kabar publik langsung muncul di halaman depan', async ({ page }) => {
  await masuk(page, 'Divisi lain', 'Sosmas'); await page.goto('/app/kelola/konten'); await page.getByRole('button', { name: 'Tulis kabar' }).click();
  const d = page.getByRole('dialog'); await d.getByLabel('Judul').fill('Donor darah bersama warga'); await d.getByLabel(/^Isi/).fill('Pendaftaran dibuka untuk umum di sekretariat.');
  const pub = d.getByRole('switch', { name: /publik/i }).or(d.getByRole('checkbox', { name: /publik/i })).or(d.getByRole('radio', { name: /publik/i })); await pub.first().click();
  await d.getByRole('button', { name: /Terbitkan|Simpan/ }).click(); await expect(d).toHaveCount(0);
  await page.goto('/kabar'); await expect(page.getByText('Donor darah bersama warga').first()).toBeVisible();
});

test('sidebar punya tiga kelompok, dan alamat HMT yang lama tetap jalan', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Raka'); const isi = (n: string) => page.locator('aside').getByRole('navigation', { name: n }).getByRole('link');
  await expect(isi('Menu utama')).toHaveText([/Home/, 'Jadwal', 'Akademik']); await expect(isi('HMT')).toHaveText(['Kabar', /Dokumen/, 'Layanan', 'Divisi']);
  await page.goto('/app/hmt?tab=dokumen'); await expect(page).toHaveURL(/\/hmt\/dokumen$/); await page.goto('/app/hmt'); await expect(page).toHaveURL(/\/hmt\/kabar$/);
});

test('pop-up mati secara bawaan, lalu Biro Yudha Bumi menayangkannya', async ({ page }) => {
  await masuk(page, 'Biro Yudha Bumi', 'Dewi'); await page.goto('/app/kelola/konten'); await page.getByRole('button', { name: 'Buat pop-up' }).click();
  const d = page.getByRole('dialog'); await d.getByLabel('Judul').fill('Pemilu himpunan minggu depan'); await d.getByLabel('Isi').fill('Cek daftar pemilih di sekretariat.'); await d.getByRole('button', { name: 'Tayangkan' }).click(); await toast(page, 'Pop-up tayang');
  await page.evaluate(() => sessionStorage.removeItem('hmt-demo-akun')); await page.goto('/app/masuk'); await page.getByRole('button', { name: /Raka/ }).first().click(); await page.getByRole('button', { name: 'Saya mengerti' }).click();
  await expect(d.getByRole('heading', { name: 'Pemilu himpunan minggu depan' })).toBeVisible(); await d.getByRole('button', { name: 'Tutup' }).last().click(); await page.reload(); await page.waitForTimeout(1200); await expect(d).toHaveCount(0);
});

test('reset mengembalikan data contoh', async ({ page }) => {
  await masuk(page, 'Non-pengurus', 'Raka'); await page.getByPlaceholder('Tambah to-do').fill('Uji reset'); await page.getByRole('button', { name: 'Tambah to-do' }).click(); await expect(page.getByText('Uji reset')).toBeVisible();
  await page.evaluate(() => sessionStorage.clear()); await page.goto('/app/masuk'); await page.getByRole('button', { name: 'Reset data demo' }).click(); await page.getByRole('button', { name: 'Reset data', exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem('hmt-demo')!.includes('Uji reset'))).toBe(false);
});

test('semua halaman muat di layar 360 px tanpa tergeser ke samping', async ({ browser }) => {
  const c = await browser.newContext({ viewport: { width: 360, height: 740 } }), page = await c.newPage(); const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message));
  await masuk(page, 'Super Admin', 'Farhan');
  for (const p of ['', '/jadwal', '/akademik', '/hmt', '/jadwal?tampil=bulan', '/hmt?tab=dokumen', '/hmt/layanan', '/hmt/divisi', '/hmt/dokumen/doc-gdk', '/rapor', '/profil', '/anggota', '/cari?q=uas', '/notifikasi', '/desain', '/kelola', '/kelola/agenda', '/kelola/kehadiran', '/kelola/presensi', '/kelola/dokumen', '/kelola/konten', '/kelola/data', '/kelola/data/finances', '/kelola/akun', '/kelola/akun?tab=divisi', '/kelola/akun?tab=periode', '/kelola/sistem', '/kelola/sistem?tab=log']) {
    await page.goto('/app' + p); await page.locator('h1').waitFor(); const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) bad.push(`${p}: lebih ${over}px`);
  }
  expect(bad).toEqual([]); await c.close();
});

for (const bagian of [0, 1, 2, 3, 4, 5]) test(`setiap pengurus bisa membuka semua menu yang muncul untuknya, bagian ${bagian + 1}`, async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/app/masuk'); await page.locator('h1').waitFor();
  const ids = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('hmt-demo')!); return [...new Set((s.assignments as { memberId: string; revokedAt?: string }[]).filter((a) => !a.revokedAt).map((a) => a.memberId))] as string[]; });
  const gagal: string[] = [];
  for (const id of ids.filter((_, i) => i % 6 === bagian)) {
    await page.evaluate((u) => { sessionStorage.setItem('hmt-demo-akun', u); const s = JSON.parse(localStorage.getItem('hmt-demo')!); if (!s.consents.some((c: { memberId: string }) => c.memberId === u)) s.consents.push({ id: 'x' + u, memberId: u, purpose: 'privasi', version: '1.0', givenAt: new Date().toISOString() }); localStorage.setItem('hmt-demo', JSON.stringify(s)); }, id);
    await page.goto('/app/kelola'); await page.locator('h1').waitFor();
    const links = await page.locator('a[href^="/app/"]').evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute('href')!))]);
    for (const l of links) { await page.goto(l); const h = await page.locator('h1').first().textContent(); if (/tidak ditemukan|gagal dibuka/.test(h ?? '')) gagal.push(`${id} ${l}: ${h}`); }
  }
  expect(gagal).toEqual([]);
});

test('semua formulir data divisi bisa dibuka dan disimpan', async ({ page }) => {
  test.setTimeout(120_000);
  await masuk(page, 'Super Admin', 'Farhan'); await page.goto('/app/kelola/data'); await page.getByRole('heading', { name: 'Data divisi' }).waitFor();
  const keys = await page.locator('main a[href^="/app/kelola/data/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')!)); expect(keys.length).toBeGreaterThan(15);
  for (const k of keys) {
    await page.goto(k); await page.getByRole('button', { name: 'Edit' }).first().click(); await page.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click();
    await toast(page, 'Data disimpan'); await expect(page.getByRole('dialog'), k).toHaveCount(0);
    await page.getByRole('button', { name: /^Tambah/ }).first().click(); await page.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click(); await expect(page.locator('[role=alert]').first(), `${k} menolak isian kosong`).toBeVisible();
  }
});
