// PDF: ler listas e fichas de pacientes (texto do PDF, via pdf.js carregado sob demanda)
// e gerar um PDF de tabela sem dependências.
import { toTable, type Table } from './sheets';

export type Tok = { s: string; x: number; y: number; w: number; h: number; page: number };

export async function pdfTokens(buf: ArrayBuffer): Promise<Tok[]> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  const out: Tok[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const tc = await page.getTextContent();
    for (const it of tc.items) {
      if (!('str' in it) || !it.str.trim()) continue;
      out.push({ s: it.str.trim(), x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || it.height, page: n });
    }
  }
  if (!out.length) throw new Error('Este PDF não tem texto selecionável (parece uma imagem escaneada). Exporte do sistema antigo em planilha ou em PDF de texto.');
  return out;
}

// Junta os pedaços de texto em linhas (mesma altura) e, dentro da linha, em células (vãos grandes separam colunas)
export function lines(toks: Tok[]) {
  const sorted = [...toks].sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);
  const ls: Tok[][] = [];
  for (const t of sorted) {
    const l = ls[ls.length - 1];
    if (l && l[0].page === t.page && Math.abs(l[0].y - t.y) < 3) l.push(t); else ls.push([t]);
  }
  return ls.map((l) => {
    l.sort((a, b) => a.x - b.x);
    const cells: Tok[] = [];
    for (const t of l) {
      const c = cells[cells.length - 1];
      if (c && t.x - (c.x + c.w) < 3) { c.s += (t.x - (c.x + c.w) > 1 ? ' ' : '') + t.s; c.w = t.x + t.w - c.x; }
      else cells.push({ ...t });
    }
    return cells;
  });
}

// Junta o pedaço que quebrou de linha: e-mails, sites e números quebrados no meio voltam sem espaço
const joinWrapped = (a: string, b: string) => {
  if (!a) return b;
  const last = a.split(' ').pop() ?? '';
  return /[@.]|^\d+$/.test(last + b.split(' ')[0]) && !/\s/.test(b) ? a + b : `${a} ${b}`;
};

/** Lê um PDF de pacientes. `looksLikeHeader` diz quantos campos conhecidos uma linha tem. */
export function readPdf(toks: Tok[], looksLikeHeader: (cells: string[]) => number): Table {
  const ls = lines(toks);
  // 1) PDF em tabela: acha a linha de cabeçalho e encaixa as células pelas colunas
  let best = -1, score = 1;
  // linhas "Campo: valor" são de ficha, não cabeçalho de tabela
  ls.forEach((l, i) => { if (l.some((c) => /^[^:]{1,30}:\s*\S/.test(c.s))) return; const s = looksLikeHeader(l.map((c) => c.s)); if (s > score) { score = s; best = i; } });
  if (best >= 0) {
    const head = ls[best].map((c) => ({ ...c }));
    const starts = head.map((c) => c.x);
    const colOf = (x: number) => { let col = 0; starts.forEach((s0, i) => { if (x + 4 >= s0) col = i; }); return col; };
    // cabeçalho que quebrou em duas linhas ("Data de" / "nascimento")
    let after = best + 1;
    while (ls[after] && ls[after][0].page === head[0].page && ls[after - 1][0].y - ls[after][0].y < 12) {
      for (const c of ls[after]) { const h = head[colOf(c.x)]; const glued = h.s + c.s; h.s = !looksLikeHeader([`${h.s} ${c.s}`]) && looksLikeHeader([glued]) ? glued : `${h.s} ${c.s}`; }
      after++;
    }
    const grid: string[][] = [head.map((c) => c.s)];
    let prev: { y: number; page: number; row: string[] } | null = null;
    const headKey = ls[best].map((c) => c.s).join('|');
    let inHead: { y: number; page: number } | null = null;
    for (const l of ls.slice(after)) {
      // cabeçalho repetido em outra página (e as linhas em que ele quebrou)
      if (l.map((c) => c.s).join('|') === headKey) { prev = null; inHead = { y: l[0].y, page: l[0].page }; continue; }
      if (inHead && inHead.page === l[0].page && inHead.y - l[0].y < 12) { inHead.y = l[0].y; continue; }
      inHead = null;
      if (l.some((c) => /^p[aá]gina \d+/i.test(c.s))) { prev = null; continue; } // rodapé
      // linha de continuação: texto quebrado dentro da célula, logo abaixo da linha anterior
      if (prev && prev.page === l[0].page && prev.y - l[0].y < 12) {
        for (const c of l) { const col = colOf(c.x); prev.row[col] = joinWrapped(prev.row[col], c.s); }
        prev.y = l[0].y;
        continue;
      }
      if (l.length < 2) { prev = null; continue; } // rodapé, número de página
      const row: string[] = head.map(() => '');
      for (const c of l) {
        const col = colOf(c.x);
        row[col] = row[col] ? `${row[col]} ${c.s}` : c.s;
      }
      grid.push(row);
      prev = { y: l[0].y, page: l[0].page, row };
    }
    return toTable(grid);
  }
  // 2) PDF em ficha ("Nome: Ana Souza", "E-mail: ..."): cada "Nome" abre um paciente
  const recs: Record<string, string>[] = [];
  const text = ls.map((l) => l.map((c) => c.s).join('  '));
  for (const line of text) {
    for (const m of line.matchAll(/([A-Za-zÀ-ú%][A-Za-zÀ-ú%()./ -]{1,30}?)\s*:\s*(.+?)(?=\s{2,}[A-Za-zÀ-ú%][A-Za-zÀ-ú%()./ -]{1,30}?\s*:|$)/g)) {
      const k = m[1].trim(), v = m[2].trim();
      if (!v) continue;
      if (/^(nome|paciente|nome completo)$/i.test(k) || !recs.length) recs.push({});
      const r = recs[recs.length - 1];
      if (!(k in r)) r[k] = v;
    }
  }
  const keys = [...new Set(recs.flatMap((r) => Object.keys(r)))];
  if (!recs.length || looksLikeHeader(keys) < 1) throw new Error('Não reconheci pacientes neste PDF. Ele precisa ter uma tabela com cabeçalho (Nome, E-mail, Telefone…) ou fichas no formato “Nome: …”.');
  return { headers: keys, rows: recs.map((r) => keys.map((k) => r[k] ?? '')) };
}

/* ---------- gerar PDF (A4 deitado, Helvetica, acentos em WinAnsi) ---------- */
const WIN: Record<string, number> = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
const winByte = (ch: string) => { const c = ch.charCodeAt(0); if (c < 128 || (c >= 160 && c < 256)) return c; return WIN[ch] ?? 63; };
const pdfStr = (s: string) => `(${[...s].map((ch) => { const b = winByte(ch); return b === 40 || b === 41 || b === 92 ? `\\${String.fromCharCode(b)}` : String.fromCharCode(b); }).join('')})`;

export function writePdfTable(title: string, subtitle: string, headers: string[], rows: string[][]): Blob {
  const W = 842, H = 595, M = 32, fs = 8, lh = 16, sub = 9.5, CWF = 0.55;
  // larguras: cada coluna recebe ao menos a sua maior palavra (até 16 letras); o espaço que sobra vai para quem tem texto longo
  const chW = fs * CWF, avail = W - 2 * M;
  const sample = rows.slice(0, 400);
  const longestWord = (i: number) => Math.min(16, Math.max(...headers[i].split(' ').map((w) => w.length), ...sample.map((r) => Math.max(0, ...(r[i] ?? '').split(' ').map((w) => w.length)))));
  const minW = headers.map((_, i) => longestWord(i) * chW + 10);
  const wantW = headers.map((h, i) => Math.max(minW[i], Math.min(34, Math.max(h.length, ...sample.map((r) => (r[i] ?? '').length))) * chW + 10));
  const sumMin = minW.reduce((a, b) => a + b, 0), sumWant = wantW.reduce((a, b) => a + b, 0);
  const cw = sumWant <= avail ? wantW.map((w) => w * (avail / sumWant))
    : sumMin <= avail ? wantW.map((w, i) => minW[i] + (w - minW[i]) * ((avail - sumMin) / (sumWant - sumMin || 1)))
    : minW.map((w) => w * (avail / sumMin));
  // quebra o texto da célula em linhas (nada é cortado; palavras longas, como e-mails, quebram no meio)
  const wrap = (s: string, w: number) => {
    const max = Math.max(3, Math.floor((w - 8) / chW));
    const out: string[] = [];
    let cur = '';
    for (const word of s.split(' ')) {
      let wd = word;
      while (wd.length > max) { if (cur) { out.push(cur); cur = ''; } out.push(wd.slice(0, max)); wd = wd.slice(max); }
      if (!cur) cur = wd; else if ((cur + ' ' + wd).length <= max) cur += ' ' + wd; else { out.push(cur); cur = wd; }
    }
    if (cur || !out.length) out.push(cur);
    return out;
  };
  const headH = lh + (Math.max(...headers.map((h, i) => wrap(h, cw[i]).length)) - 1) * sub;
  const top = H - M - 14 - 15 - 24 - headH, bottom = M + 10;
  const pagesRows: string[][][][] = [[]];
  let y = top;
  for (const r of rows) {
    const cells = headers.map((_, i) => wrap(r[i] ?? '', cw[i]));
    const h = lh + (Math.max(...cells.map((c) => c.length)) - 1) * sub;
    if (y - h < bottom) { pagesRows.push([]); y = top; }
    pagesRows[pagesRows.length - 1].push(cells); y -= h;
  }
  const pages: string[] = [];
  const total = pagesRows.length;
  pagesRows.forEach((pr, p) => {
    let c = '';
    const text = (x: number, y: number, s: string, size: number, bold = false, rgb = '0.12 0.2 0.15') => { if (s) c += `BT ${rgb} rg /${bold ? 'F2' : 'F1'} ${size} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td ${pdfStr(s)} Tj ET
`; };
    let y = H - M - 14;
    text(M, y, title, 15, true); y -= 15;
    text(M, y, subtitle, 8.5, false, '0.4 0.45 0.42'); y -= 24;
    const hl = headers.map((h, i) => wrap(h, cw[i])), hh = lh + (Math.max(...hl.map((l) => l.length)) - 1) * sub;
    c += `0.184 0.353 0.239 rg ${M} ${(y - hh + lh - 5).toFixed(1)} ${W - 2 * M} ${hh} re f
`;
    let x = M;
    hl.forEach((l, i) => { l.forEach((ln, k) => text(x + 4, y - k * sub, ln, fs, true, '1 1 1')); x += cw[i]; });
    y -= hh;
    pr.forEach((cells, ri) => {
      const n = Math.max(...cells.map((cl) => cl.length)), h = lh + (n - 1) * sub;
      if (ri % 2) c += `0.95 0.97 0.95 rg ${M} ${(y - h + lh - 5).toFixed(1)} ${W - 2 * M} ${h} re f
`;
      x = M;
      cells.forEach((cl, i) => { cl.forEach((ln, k) => text(x + 4, y - k * sub, ln, fs)); x += cw[i]; });
      y -= h;
    });
    text(M, M - 12, 'Sálvia · nutrição de precisão', 7, false, '0.5 0.55 0.52');
    text(W - M - 60, M - 12, `Página ${p + 1} de ${total}`, 7, false, '0.5 0.55 0.52');
    pages.push(c);
  });
  // monta os objetos
  const objs: string[] = [];
  const add = (s: string) => { objs.push(s); return objs.length; };
  const catalog = add(''), pagesId = add('');
  const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids: number[] = [];
  for (const content of pages) {
    const cs = add(`<< /Length ${content.length} >>\nstream\n${content}endstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${cs} 0 R >>`));
  }
  objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offs: number[] = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R /Info << /Producer (Salvia) /Title ${pdfStr(title)} >> >>\nstartxref\n${xref}\n%%EOF`;
  // a string já está em bytes WinAnsi (um caractere = um byte)
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: 'application/pdf' });
}
