// Planilhas sem dependências: CSV (qualquer separador e codificação) e Excel .xlsx (ler e gerar).
// O .xlsx é um zip de XMLs; lemos com DecompressionStream e escrevemos sem compressão.

export type Table = { headers: string[]; rows: string[][] };

/* ---------- texto: UTF-8 com fallback para Windows-1252 (planilhas antigas do Excel) ---------- */
export function decodeText(buf: ArrayBuffer): string {
  const utf = new TextDecoder('utf-8').decode(buf);
  if (!utf.includes('�')) return utf.replace(/^﻿/, '');
  return new TextDecoder('windows-1252').decode(buf);
}

/* ---------- CSV ---------- */
export function parseCsv(text: string): Table {
  const first = text.split(/\r?\n/).find((l) => l.trim()) ?? '';
  const count = (c: string) => first.split(c).length - 1;
  const sep = [';', ',', '\t', '|'].sort((a, b) => count(b) - count(a))[0];
  const out: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"' && cell === '') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim())) out.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) out.push(row);
  return toTable(out);
}

// A primeira linha com 2+ células preenchidas vira cabeçalho (pula títulos e linhas em branco do topo)
export function toTable(grid: string[][]): Table {
  const clean = grid.map((r) => r.map((c) => (c ?? '').toString().trim()));
  const h = clean.findIndex((r) => r.filter(Boolean).length >= 2);
  if (h < 0) return { headers: [], rows: [] };
  const headers = clean[h].map((x, i) => x || `Coluna ${i + 1}`);
  const rows = clean.slice(h + 1).filter((r) => r.some(Boolean)).map((r) => headers.map((_, i) => r[i] ?? ''));
  return { headers, rows };
}

export function writeCsv(headers: string[], rows: (string | number)[][]): string {
  // números com vírgula decimal, como o Excel brasileiro espera em CSV com ponto e vírgula
  const q = (v: unknown) => { const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? ''); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + [headers, ...rows].map((r) => r.map(q).join(';')).join('\r\n');
}

/* ---------- zip ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

export async function unzip(buf: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const b = new Uint8Array(buf), v = new DataView(buf), files = new Map<string, Uint8Array>();
  let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Arquivo .xlsx corrompido ou não é um Excel.');
  const n = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    const raw = b.subarray(start, start + csize);
    files.set(name, method === 0 ? raw : await inflate(raw));
    p += 46 + nl + xl + cl;
  }
  return files;
}

export function zip(files: [string, string][]): Blob {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], central: Uint8Array[] = [];
  let off = 0;
  for (const [name, text] of files) {
    const nb = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const h = new Uint8Array(30 + nb.length), hv = new DataView(h.buffer);
    hv.setUint32(0, 0x04034b50, true); hv.setUint16(4, 20, true); hv.setUint16(6, 0x0800, true);
    hv.setUint32(14, crc, true); hv.setUint32(18, data.length, true); hv.setUint32(22, data.length, true); hv.setUint16(26, nb.length, true);
    h.set(nb, 30);
    const c = new Uint8Array(46 + nb.length), cv = new DataView(c.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, nb.length, true); cv.setUint32(42, off, true);
    c.set(nb, 46);
    parts.push(h, data); central.push(c); off += h.length + data.length;
  }
  const size = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, size, true); ev.setUint32(16, off, true);
  return new Blob([...parts, ...central, end] as BlobPart[], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ---------- xlsx: ler a primeira aba ---------- */
const xml = (u8?: Uint8Array) => (u8 ? new DOMParser().parseFromString(new TextDecoder().decode(u8), 'application/xml') : null);
const colIndex = (ref: string) => { const l = ref.replace(/\d+/g, ''); let n = 0; for (const ch of l) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };

export async function readXlsx(buf: ArrayBuffer): Promise<Table> {
  const f = await unzip(buf);
  const shared = [...(xml(f.get('xl/sharedStrings.xml'))?.getElementsByTagName('si') ?? [])]
    .map((si) => [...si.getElementsByTagName('t')].map((t) => t.textContent ?? '').join(''));
  // datas: estilos com formato de data convertem o número de série do Excel
  const styles = xml(f.get('xl/styles.xml'));
  const custom = new Map([...(styles?.getElementsByTagName('numFmt') ?? [])].map((n) => [Number(n.getAttribute('numFmtId')), n.getAttribute('formatCode') ?? '']));
  const xfs = [...(styles?.getElementsByTagName('cellXfs')[0]?.getElementsByTagName('xf') ?? [])].map((x) => Number(x.getAttribute('numFmtId') ?? 0));
  const isDate = (s: number) => { const id = xfs[s] ?? 0; return (id >= 14 && id <= 22) || (id >= 164 && /[dy]/i.test((custom.get(id) ?? '').replace(/\[[^\]]*\]|"[^"]*"/g, ''))); };
  const sheetName = [...f.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.replace(/\D/g, '')) - parseInt(b.replace(/\D/g, '')))[0];
  const sheet = xml(f.get(sheetName));
  if (!sheet) throw new Error('Não achei nenhuma aba nesta planilha.');
  const grid: string[][] = [];
  for (const r of sheet.getElementsByTagName('row')) {
    const row: string[] = [];
    for (const c of r.getElementsByTagName('c')) {
      const t = c.getAttribute('t'), s = Number(c.getAttribute('s') ?? 0), v = c.getElementsByTagName('v')[0]?.textContent ?? '';
      let val = v;
      if (t === 's') val = shared[Number(v)] ?? '';
      else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map((x) => x.textContent ?? '').join('');
      else if (t === 'b') val = v === '1' ? 'sim' : 'não';
      else if (t === 'd') val = v.slice(0, 10);
      else if (v && (!t || t === 'n') && isDate(s)) { const d = new Date(Math.round((Number(v) - 25569) * 86400000)); val = d.toISOString().slice(0, 10); }
      row[colIndex(c.getAttribute('r') ?? 'A')] = val;
    }
    grid.push(Array.from(row, (x) => x ?? ''));
  }
  return toTable(grid);
}

/* ---------- xlsx: gerar ---------- */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const ref = (c: number, r: number) => { let s = '', n = c + 1; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return `${s}${r}`; };

export function writeXlsx(sheet: string, headers: string[], rows: (string | number)[][]): Blob {
  const cell = (v: string | number, c: number, r: number, head = false) =>
    typeof v === 'number' && Number.isFinite(v) ? `<c r="${ref(c, r)}"><v>${v}</v></c>`
      : `<c r="${ref(c, r)}" t="inlineStr"${head ? ' s="1"' : ''}><is><t xml:space="preserve">${esc(String(v ?? ''))}</t></is></c>`;
  const widths = headers.map((h, i) => Math.min(48, Math.max(h.length, ...rows.slice(0, 300).map((r) => String(r[i] ?? '').length)) + 2));
  const body = [headers, ...rows].map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => cell(v, ci, ri + 1, ri === 0)).join('')}</row>`).join('');
  const ws = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData><autoFilter ref="A1:${ref(headers.length - 1, rows.length + 1)}"/></worksheet>`;
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(sheet).slice(0, 31)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2F5A3D"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'],
    ['xl/worksheets/sheet1.xml', ws],
  ]);
}
