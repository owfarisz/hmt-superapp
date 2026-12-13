import { expect, test } from 'vitest';
import { bacaBerkas, bacaIcs } from '@/lib/ics';
import { clock, dateKey } from '@/lib/time';
const cal = (...e: string[]) => ['BEGIN:VCALENDAR', ...e.flatMap((x) => ['BEGIN:VEVENT', ...x.split('|'), 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
const D = ['2027-01-01', '2027-02-28'] as const;
test('waktu UTC, zona bernama, dan zona lain jatuh di jam WIB yang benar', () => {
  const x = bacaIcs(cal('UID:a|DTSTART:20270104T020000Z|DTEND:20270104T030000Z|SUMMARY:Rapat\\, tim', 'UID:b|DTSTART;TZID=Asia/Jakarta:20270105T130000|DTEND;TZID=Asia/Jakarta:20270105T143000|SUMMARY:Les', 'UID:c|DTSTART;TZID=America/New_York:20270106T080000|DTEND;TZID=America/New_York:20270106T090000|SUMMARY:Webinar'), ...D);
  expect(x.map((i) => [i.title, dateKey(i.start), clock(i.start), clock(i.end)])).toEqual([['Rapat, tim', '2027-01-04', '09.00', '10.00'], ['Les', '2027-01-05', '13.00', '14.30'], ['Webinar', '2027-01-06', '20.00', '21.00']]);
});
test('seharian dan beberapa hari', () => { const x = bacaIcs(cal('UID:a|DTSTART;VALUE=DATE:20270110|DTEND;VALUE=DATE:20270113|SUMMARY:Ekskursi'), ...D); expect(x.map((i) => dateKey(i.start))).toEqual(['2027-01-10', '2027-01-11', '2027-01-12']); expect(x.every((i) => i.allDay)).toBe(true); });
test('mingguan dengan tanggal yang dihapus dan dipindah', () => {
  const x = bacaIcs(cal('UID:w|DTSTART;TZID=Asia/Jakarta:20270104T190000|DTEND;TZID=Asia/Jakarta:20270104T200000|RRULE:FREQ=WEEKLY;BYDAY=MO,TH;COUNT=6|EXDATE;TZID=Asia/Jakarta:20270107T190000|SUMMARY:Gym', 'UID:w|RECURRENCE-ID;TZID=Asia/Jakarta:20270111T190000|DTSTART;TZID=Asia/Jakarta:20270112T170000|DTEND;TZID=Asia/Jakarta:20270112T180000|SUMMARY:Gym pindah'), ...D);
  expect(x.map((i) => dateKey(i.start))).toEqual(['2027-01-04', '2027-01-12', '2027-01-14', '2027-01-18', '2027-01-21']); expect(x[1].title).toBe('Gym pindah');
});
test('pengulangan yang dimulai jauh sebelum rentang, bulanan, dan tahunan', () => {
  expect(bacaIcs(cal('UID:d|DTSTART;TZID=Asia/Jakarta:20240101T060000|DTEND;TZID=Asia/Jakarta:20240101T063000|RRULE:FREQ=DAILY;UNTIL=20270103T165959Z|SUMMARY:Lari'), ...D)).toHaveLength(3);
  expect(bacaIcs(cal('UID:m|DTSTART;TZID=Asia/Jakarta:20260113T090000|DTEND;TZID=Asia/Jakarta:20260113T100000|RRULE:FREQ=MONTHLY;BYDAY=2TU|SUMMARY:Arisan'), ...D).map((i) => dateKey(i.start))).toEqual(['2027-01-12', '2027-02-09']);
  expect(bacaIcs(cal('UID:y|DTSTART;VALUE=DATE:20050214|DTEND;VALUE=DATE:20050215|RRULE:FREQ=YEARLY|SUMMARY:Ulang tahun'), ...D).map((i) => dateKey(i.start))).toEqual(['2027-02-14']);
});
test('baris terlipat, alarm, dan kejadian batal', () => { const x = bacaIcs(cal('UID:a|DTSTART:20270104T020000Z|DURATION:PT90M|SUMMARY:Judul yang sang\r\n at panjang|BEGIN:VALARM|SUMMARY:alarm|END:VALARM', 'UID:b|DTSTART:20270104T020000Z|STATUS:CANCELLED|SUMMARY:Batal'), ...D); expect(x).toHaveLength(1); expect(x[0].title).toBe('Judul yang sangat panjang'); expect(clock(x[0].end)).toBe('10.30'); });
test('menolak berkas yang bukan kalender', async () => { await expect(bacaBerkas(new Blob(['halo']), ...D)).rejects.toThrow(); });
test('ekspor Google berupa zip', async () => { const b = Uint8Array.from(atob('UEsDBBQAAAAIAJV9jV0QCfiKYQAAAKAAAAAPABwAYUBjb250b2guaWQuaWNzVVQJAAP5Wh5r+Voea3V4CwABBPUBAAAEAAAAAHNydff0swpzdvRx9XNxDOLlcoIIuIa5+oXwcoV6ulhV8XK5hASHOAaFWBkZGJkbGBqYhBgYGQBBFEgGqA9J3BgqHhzq6+sYFGnlkliUqVCVWaCQgpPBywUyAmYjmI1wDgBQSwECHgMUAAAACACVfY1dEAn4imEAAACgAAAADwAYAAAAAAABAAAApIEAAAAAYUBjb250b2guaWQuaWNzVVQFAAP5Wh5rdXgLAAEE9QEAAAQAAAAAUEsFBgAAAAABAAEAVQAAAKoAAAAAAA=='), (c) => c.charCodeAt(0)); expect((await bacaBerkas(new Blob([b]), ...D)).map((x) => x.title)).toEqual(['Dari zip dari zip dari zip dari zip']); });
