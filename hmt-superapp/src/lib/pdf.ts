import { UserError } from './store';
/** Ambil teks PDF per halaman dan per baris di browser. Berkas tidak dikirim ke mana pun. */
export async function readPdf(file: File): Promise<string[][]> {
  if (file.size > 15e6) throw new UserError('Ukuran PDF maksimal 15 MB.');
  const pdfjs = await import('pdfjs-dist'); pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  let doc; try { doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise; } catch { throw new UserError('Berkas ini tidak bisa dibaca sebagai PDF. Ekspor ulang dokumennya ke PDF.'); }
  if (doc.numPages > 60) throw new UserError('Di prototipe, dokumen dibatasi 60 halaman.');
  const pages: string[][] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const items = (await (await doc.getPage(n)).getTextContent()).items as { str: string; transform: number[]; hasEOL: boolean }[]; const raw: string[] = []; let cur = '', y: number | null = null;
    for (const i of items) { const yy = Math.round(i.transform?.[5] ?? 0); if (y !== null && i.str.trim() && Math.abs(yy - y) > 3 && cur.trim()) { raw.push(cur); cur = ''; } cur += i.str; if (i.str.trim()) y = yy; if (i.hasEOL) { if (cur.trim()) raw.push(cur); cur = ''; } } if (cur.trim()) raw.push(cur);
    const lines: string[] = []; for (const r of raw.map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean)) { const p = lines[lines.length - 1]; if (p && !/[.:;?!]$/.test(p) && /^[a-z(,]/.test(r)) lines[lines.length - 1] = `${p} ${r}`; else lines.push(r); } pages.push(lines);
  }
  if (!pages.some((p) => p.length)) throw new UserError('PDF ini hasil pindaian dan tidak punya teks. Jalankan OCR dulu, atau ekspor dari Word atau Google Docs.');
  return pages.filter((p) => p.length);
}
