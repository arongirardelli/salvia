import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, CircleCheck, Download, FileJson, FileSpreadsheet, FileText, FileUp, RefreshCw, Undo2, UploadCloud, X } from 'lucide-react';
import { useStore } from '../store';
import { household, itemMacros, radar, WEEK, type Patient } from '../engine';
import { FOOD } from '../data/foods';
import { isoDay, STAGES, type Stage } from '../clinic';
import { decodeText, parseCsv, readXlsx, writeCsv, writeXlsx, type Table } from '../io/sheets';
import { pdfTokens, readPdf, writePdfTable } from '../io/pdf';
import { dietToPlan, parseDiet } from '../io/diet';
import DietImport, { matchByName, type DietFile } from './DietImport';
import { applyUpdate, autoMapping, buildDrafts, EXPORT_COLS, FIELDS, headerScore, phoneBR, TEMPLATE_HEADERS, TEMPLATE_ROWS, toPatient, type Draft, type Mapping } from '../io/patients';

type Src = { name: string; kind: 'csv' | 'xlsx' | 'pdf' | 'json'; table: Table; backup?: Patient[] };
type Done = { added: string[]; before: Patient[]; skipped: number; file: string; diets?: boolean };
const PAGE = 40;

const save = (name: string, blob: Blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
const stamp = () => isoDay(0);

export default function DataIO() {
  const { patients, lib, bulk, toast, go } = useStore();
  const [src, setSrc] = useState<Src | null>(null);
  const [map, setMap] = useState<Mapping>([]);
  const [step, setStep] = useState<'colunas' | 'revisao'>('colunas');
  const [loading, setLoading] = useState('');
  const [err, setErr] = useState('');
  const [drag, setDrag] = useState(false);
  const [dupMode, setDupMode] = useState<'atualizar' | 'pular'>('atualizar');
  const [stage, setStage] = useState<Stage>('pronto');
  const [tag, setTag] = useState('');
  const [off, setOff] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<'todos' | 'novos' | 'existentes' | 'avisos' | 'erros'>('todos');
  const [page, setPage] = useState(0);
  const [done, setDone] = useState<Done | null>(null);
  const [diets, setDiets] = useState<DietFile[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const drafts = useMemo(() => (src ? buildDrafts(src.table, map, patients) : []), [src, map, patients]);

  async function open(files: File[]) {
    if (!files.length) return;
    setErr(''); setDone(null); setDiets([]);
    // PDFs de dieta (um ou vários de uma vez) vão para a revisão de planos alimentares
    const pdfs = files.filter((f) => /\.pdf$/i.test(f.name));
    if (pdfs.length) {
      const found: DietFile[] = [], other: File[] = [], bad: string[] = [];
      for (const [k, f] of pdfs.entries()) {
        setLoading(`Lendo ${f.name}${pdfs.length > 1 ? ` (${k + 1} de ${pdfs.length})` : ''}…`);
        try {
          const toks = await pdfTokens(await f.arrayBuffer());
          const doc = parseDiet(toks);
          if (doc) { const m = matchByName(doc.patientName, patients); found.push({ file: f.name, doc, plan: dietToPlan(doc), match: m?.id ?? 'novo', include: true }); }
          else other.push(f);
        } catch (e) { bad.push(`${f.name}: ${e instanceof Error ? e.message : 'não consegui ler'}`); }
      }
      setLoading('');
      if (found.length) {
        setSrc(null); setDiets(found);
        const skipped = [...other.map((f) => `${f.name} não parece um plano alimentar`), ...bad];
        if (skipped.length) setErr(skipped.join(' · '));
        return;
      }
      if (bad.length) { setErr(bad.join(' · ')); return; }
      files = other;
    }
    if (files.length > 1) { setErr('Para planilhas, envie um arquivo por vez. Vários arquivos juntos só para dietas em PDF.'); return; }
    const file = files[0];
    setLoading(`Lendo ${file.name}…`);
    try {
      const buf = await file.arrayBuffer();
      const ext = file.name.toLowerCase().split('.').pop() ?? '';
      let s: Src;
      if (ext === 'xlsx' || ext === 'xlsm') s = { name: file.name, kind: 'xlsx', table: await readXlsx(buf) };
      else if (ext === 'xls') throw new Error('Arquivos .xls (Excel 97-2003) não são lidos. Abra no Excel e use “Salvar como” .xlsx ou .csv.');
      else if (ext === 'pdf') s = { name: file.name, kind: 'pdf', table: readPdf(await pdfTokens(buf), headerScore) };
      else if (ext === 'json') {
        const j = JSON.parse(decodeText(buf));
        const list: Patient[] = Array.isArray(j) ? j : j.patients;
        if (!Array.isArray(list) || !list[0]?.plan) throw new Error('Este .json não é uma cópia da Sálvia.');
        s = { name: file.name, kind: 'json', backup: list, table: { headers: ['Nome', 'E-mail', 'Telefone', 'CPF'], rows: list.map((p) => [p.name, p.email, p.phone, p.cpf ?? '']) } };
      } else s = { name: file.name, kind: 'csv', table: parseCsv(decodeText(buf)) };
      if (!s.table.rows.length) throw new Error('Não encontrei linhas de pacientes neste arquivo.');
      const m = autoMapping(s.table);
      if (!m.includes('name')) {
        // sem coluna "Nome" reconhecível: a primeira coluna de texto costuma ser o nome
        const i = s.table.headers.findIndex((_, c) => s.table.rows.slice(0, 20).some((r) => /[a-zà-ú]{3,}\s+[a-zà-ú]{2,}/i.test(r[c] ?? '')));
        if (i >= 0) m[i] = 'name';
      }
      setSrc(s); setMap(m); setOff(new Set()); setPage(0); setFilter('todos');
      setTag(`Importado ${stamp().split('-').reverse().slice(0, 2).join('/')}`);
      setStep(s.kind === 'json' ? 'revisao' : 'colunas');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Não consegui ler este arquivo.');
    } finally { setLoading(''); }
  }

  const status = (d: Draft) => (d.issues.length ? 'erro' : d.match ? 'existe' : 'novo');
  const chosen = drafts.filter((d) => !d.issues.length && !off.has(d.key) && !(d.match && dupMode === 'pular'));
  const counts = {
    novos: drafts.filter((d) => status(d) === 'novo').length, existentes: drafts.filter((d) => status(d) === 'existe').length,
    erros: drafts.filter((d) => d.issues.length).length, avisos: drafts.filter((d) => d.warnings.length && !d.issues.length).length,
    grouped: src ? src.table.rows.length - drafts.length : 0,
  };
  const shown = drafts.filter((d) => filter === 'todos' || (filter === 'novos' ? status(d) === 'novo' : filter === 'existentes' ? status(d) === 'existe' : filter === 'erros' ? d.issues.length : d.warnings.length && !d.issues.length));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));

  function runImport() {
    if (!src || !chosen.length) return;
    const add: Patient[] = [], upd: Record<string, (p: Patient) => void> = {}, before: Patient[] = [];
    const extraTags = tag.trim() ? [tag.trim()] : [];
    for (const d of chosen) {
      const full = src.backup?.[d.rows[0]];
      if (d.match) {
        const cur = patients.find((p) => p.id === d.match)!;
        before.push(structuredClone(cur));
        upd[d.match] = full
          ? (p) => { Object.assign(p, structuredClone(full), { id: p.id }); }
          : (p) => { applyUpdate(p, d, src.name); p.tags = [...new Set([...p.tags, ...extraTags])]; };
      } else if (full) {
        add.push({ ...structuredClone(full), id: `p${Math.random().toString(36).slice(2, 9)}` });
      } else {
        const p = toPatient(d, src.name);
        if (!d.stage) p.stage = stage;
        p.tags = [...new Set([...p.tags, ...extraTags])];
        add.push(p);
      }
    }
    bulk(add, upd);
    setDone({ added: add.map((p) => p.id), before, skipped: drafts.length - chosen.length, file: src.name });
    setSrc(null);
    toast(`${add.length} paciente${add.length === 1 ? '' : 's'} importado${add.length === 1 ? '' : 's'}${before.length ? ` e ${before.length} atualizado${before.length === 1 ? '' : 's'}` : ''}.`);
  }
  function undo() {
    if (!done) return;
    const restore: Record<string, (p: Patient) => void> = {};
    for (const b of done.before) restore[b.id] = (p) => { Object.assign(p, structuredClone(b)); };
    bulk([], restore, done.added);
    setDone(null);
    toast('Importação desfeita: tudo voltou como estava.');
  }

  return (
    <>
      <div className="top">
        <div><div className="eyebrow">Consultório</div><h1>Importar e exportar</h1><p>Traga seus pacientes de qualquer sistema em planilha, CSV ou PDF, e leve uma cópia quando quiser. Nada entra sem você revisar.</p></div>
      </div>

      {done && (
        <div className="card pad io-done" style={{ marginBottom: 16 }}>
          <div className="row between wrap" style={{ gap: 12 }}>
            <div className="row" style={{ gap: 12 }}>
              <CircleCheck size={28} color="var(--accent)" />
              <div><b>Importação concluída · {done.file}</b><div className="small muted">{done.diets ? `${done.added.length + done.before.length} plano${done.added.length + done.before.length === 1 ? '' : 's'} alimentar${done.added.length + done.before.length === 1 ? '' : 'es'} importado${done.added.length + done.before.length === 1 ? '' : 's'} (${done.added.length} paciente${done.added.length === 1 ? '' : 's'} novo${done.added.length === 1 ? '' : 's'}). O plano fica oculto no app até você revisar e publicar na ficha do paciente.` : `${done.added.length} novos · ${done.before.length} atualizados · ${done.skipped} não importados. Os novos têm a etiqueta do lote e o plano nasce oculto, pronto para você montar.`}</div></div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-line btn-sm" onClick={undo}><Undo2 size={14} /> Desfazer importação</button>
              <button className="btn btn-ink btn-sm" onClick={() => go({ view: 'pacientes' })}>Ver pacientes <ArrowRight size={14} /></button>
            </div>
          </div>
        </div>
      )}

      {diets.length > 0 && err && <div className="io-err" style={{ marginBottom: 12 }}><AlertTriangle size={15} /> {err}</div>}
      {diets.length > 0 && <DietImport diets={diets} setDiets={setDiets} onCancel={() => { setDiets([]); setErr(''); }} onDone={(r) => { setDiets([]); setErr(''); setDone({ ...r, diets: true }); }} />}

      {!src && !diets.length && (
        <div className="grid g2" style={{ alignItems: 'start' }}>
          <div className="card pad">
            <div className="eyebrow">Importar pacientes</div>
            <h3 style={{ margin: '4px 0 12px' }}>Migre do sistema antigo em minutos</h3>
            <button className={`io-drop ${drag ? 'on' : ''}`} onClick={() => input.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); open([...e.dataTransfer.files]); }}>
              {loading ? <RefreshCw size={30} className="spin" /> : <UploadCloud size={30} />}
              <b>{loading || 'Arraste o arquivo aqui ou clique para escolher'}</b>
              <span className="small muted">Planilha de pacientes (Excel, CSV ou PDF), dietas em PDF (várias de uma vez) ou uma cópia da Sálvia</span>
            </button>
            <input ref={input} type="file" hidden multiple accept=".xlsx,.xlsm,.xls,.csv,.txt,.tsv,.pdf,.json" onChange={(e) => { open([...(e.target.files ?? [])]); e.target.value = ''; }} />
            {err && <div className="io-err"><AlertTriangle size={15} /> {err}</div>}
            <ol className="io-steps small">
              <li><b>Primeiro, a lista de pacientes</b> exportada do sistema antigo (Prime Coach, WebDiet, Dietbox, planilha própria). A Sálvia reconhece as colunas sozinha e quem já existe é atualizado, não duplicado.</li>
              <li><b>Depois, as dietas em PDF</b> (pode arrastar várias juntas). Refeições, horários, opções de troca, quantidades, macros, observações e orientações viram o plano alimentar de cada paciente, ligado pelo nome.</li>
              <li><b>Revise antes de entrar:</b> a Sálvia confere as calorias com o PDF e mostra o plano como vai ficar. O plano entra oculto até você publicar.</li>
            </ol>
            <div className="row wrap" style={{ gap: 8 }}>
              <button className="btn btn-line btn-sm" onClick={() => save('salvia-modelo-importacao.xlsx', writeXlsx('Pacientes', TEMPLATE_HEADERS, TEMPLATE_ROWS))}><FileSpreadsheet size={14} /> Baixar planilha modelo</button>
            </div>
          </div>
          <Exporter patients={patients} lib={lib} toast={toast} />
        </div>
      )}

      {src && step === 'colunas' && (
        <div className="card pad">
          <div className="row between wrap" style={{ gap: 12, marginBottom: 14 }}>
            <div><div className="eyebrow">Passo 1 de 2 · Colunas</div><h3 style={{ margin: '4px 0 0' }}>{src.name}</h3>
              <div className="small muted">{src.table.rows.length} linhas · {src.table.headers.length} colunas · reconhecemos {map.filter((m) => m !== 'note' && m !== 'ignore').length}. O que não tiver campo próprio vai para as notas do paciente, para nada se perder.</div></div>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-line btn-sm" onClick={() => setSrc(null)}><X size={14} /> Trocar arquivo</button>
              <button className="btn btn-ink btn-sm" disabled={!map.includes('name')} onClick={() => setStep('revisao')}>Revisar pacientes <ArrowRight size={14} /></button>
            </div>
          </div>
          {!map.includes('name') && <div className="io-err"><AlertTriangle size={15} /> Indique qual coluna tem o nome do paciente.</div>}
          <div style={{ overflowX: 'auto' }}>
            <table className="t">
              <thead><tr><th>Coluna no arquivo</th><th>Exemplos</th><th>Vai para</th></tr></thead>
              <tbody>
                {src.table.headers.map((h, i) => {
                  const ex = src.table.rows.map((r) => r[i]).filter(Boolean).slice(0, 3);
                  return (
                    <tr key={i}>
                      <td><b>{h}</b></td>
                      <td className="small muted" style={{ maxWidth: 360 }}>{ex.length ? ex.join(' · ') : <i>vazia</i>}</td>
                      <td>
                        <select className={`input io-map ${map[i] === 'note' ? 'note' : map[i] === 'ignore' ? 'ign' : 'ok'}`} value={map[i]}
                          onChange={(e) => { const v = e.target.value as Mapping[number]; setMap(map.map((m, j) => (j === i ? v : m === v && v !== 'note' && v !== 'ignore' ? 'note' : m))); }}>
                          {FIELDS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                          <option value="note">Guardar nas notas</option>
                          <option value="ignore">Ignorar</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {src && step === 'revisao' && (
        <div className="card pad">
          <div className="row between wrap" style={{ gap: 12 }}>
            <div><div className="eyebrow">{src.kind === 'json' ? 'Cópia da Sálvia' : 'Passo 2 de 2 · Revisão'}</div><h3 style={{ margin: '4px 0 0' }}>{drafts.length} pacientes em {src.name}</h3>
              <div className="small muted">{counts.grouped > 0 ? `${counts.grouped} ${counts.grouped === 1 ? 'linha repetida' : 'linhas repetidas'} da mesma pessoa ${counts.grouped === 1 ? 'virou' : 'viraram'} histórico de peso. ` : ''}Desmarque quem não deve entrar.</div></div>
            <div className="row" style={{ gap: 8 }}>
              {src.kind !== 'json' && <button className="btn btn-line btn-sm" onClick={() => setStep('colunas')}>Voltar às colunas</button>}
              <button className="btn btn-line btn-sm" onClick={() => setSrc(null)}><X size={14} /> Cancelar</button>
            </div>
          </div>

          <div className="io-kpis">
            {([['todos', 'Todos', drafts.length], ['novos', 'Novos', counts.novos], ['existentes', 'Já estão na Sálvia', counts.existentes], ['avisos', 'Com avisos', counts.avisos], ['erros', 'Não entram', counts.erros]] as const).map(([k, l, n]) => (
              <button key={k} className={`io-kpi ${filter === k ? 'on' : ''} ${k}`} onClick={() => { setFilter(k); setPage(0); }}><b className="num">{n}</b><span>{l}</span></button>
            ))}
          </div>

          <div className="grid g3 io-opts">
            <div className="field"><label>Quem já está na Sálvia</label>
              <div className="seg"><button className={dupMode === 'atualizar' ? 'on' : ''} onClick={() => setDupMode('atualizar')}>Atualizar dados</button><button className={dupMode === 'pular' ? 'on' : ''} onClick={() => setDupMode('pular')}>Pular</button></div>
              <span className="tiny muted">{src.kind === 'json' ? 'Atualizar troca a ficha inteira pela versão da cópia.' : 'Atualizar preenche e corrige o cadastro e soma pesagens novas. Plano e histórico ficam.'}</span></div>
            {src.kind !== 'json' && <div className="field"><label>Etapa dos novos</label>
              <select className="input" value={stage} onChange={(e) => setStage(e.target.value as Stage)}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
              <span className="tiny muted">Se o arquivo tiver a coluna Etapa, ela vale.</span></div>}
            {src.kind !== 'json' && <div className="field"><label>Etiqueta do lote</label><input className="input" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Ex.: Vindos do WebDiet" />
              <span className="tiny muted">Ajuda a filtrar e conferir quem veio nesta importação.</span></div>}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="t io-table">
              <thead><tr>
                <th style={{ width: 34 }}><input type="checkbox" checked={shown.every((d) => !off.has(d.key))} onChange={(e) => { const n = new Set(off); shown.forEach((d) => (e.target.checked ? n.delete(d.key) : n.add(d.key))); setOff(n); }} aria-label="Marcar todos" /></th>
                <th>Paciente</th><th>Contato</th><th>Perfil</th><th className="r">Peso</th><th>Situação</th><th>Avisos</th>
              </tr></thead>
              <tbody>
                {shown.slice(page * PAGE, (page + 1) * PAGE).map((d) => {
                  const st = status(d), cur = d.match ? patients.find((p) => p.id === d.match) : undefined;
                  const excluded = !!d.issues.length || off.has(d.key) || (st === 'existe' && dupMode === 'pular');
                  return (
                    <tr key={d.key} className={excluded ? 'io-off' : ''}>
                      <td><input type="checkbox" disabled={!!d.issues.length} checked={!d.issues.length && !off.has(d.key)} onChange={() => { const n = new Set(off); if (n.has(d.key)) n.delete(d.key); else n.add(d.key); setOff(n); }} aria-label={`Importar ${d.name}`} /></td>
                      <td><b className="pv">{d.name || <i className="muted">sem nome</i>}</b><div className="tiny muted">{d.rows.length > 1 ? `${d.rows.length} linhas agrupadas` : `registro ${d.rows[0] + 1}`}{d.cpf ? ` · CPF ${d.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')}` : ''}</div></td>
                      <td className="small"><span className="pv">{d.email || '—'}</span><div className="tiny muted pv">{d.phone ? phoneBR(d.phone) : ''}</div></td>
                      <td className="small">{d.sex === 'F' ? 'Feminino' : d.sex === 'M' ? 'Masculino' : '—'}{d.age ? ` · ${d.age} anos` : ''}<div className="tiny muted">{d.goal ? { perda: 'Perda de gordura', ganho: 'Hipertrofia', manutencao: 'Manutenção' }[d.goal] : d.goalNote ?? ''}</div></td>
                      <td className="r num small">{d.weightKg ? `${String(d.weightKg).replace('.', ',')} kg` : '—'}{d.weights.length > 1 && <div className="tiny muted">{d.weights.length} pesagens</div>}</td>
                      <td>{st === 'erro' ? <span className="pill coral">Não entra</span> : st === 'existe' ? <span className="pill gold" title={cur?.name}>{dupMode === 'pular' ? 'Já existe · pula' : 'Atualiza'} · por {d.matchBy}</span> : <span className="pill">Novo</span>}</td>
                      <td className="tiny">{[...d.issues, ...d.warnings].join(' · ') || <span className="muted">—</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!shown.length && <div className="small muted" style={{ padding: 18 }}>Nenhum paciente neste filtro.</div>}
          </div>

          <div className="row between wrap" style={{ gap: 12, marginTop: 14 }}>
            <div className="row small" style={{ gap: 8 }}>
              {pages > 1 && <><button className="btn btn-line btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</button><span className="muted">Página {page + 1} de {pages}</span><button className="btn btn-line btn-sm" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Próxima</button></>}
            </div>
            <button className="btn btn-primary" disabled={!chosen.length} onClick={runImport}><FileUp size={15} /> Importar {chosen.length} paciente{chosen.length === 1 ? '' : 's'}</button>
          </div>
        </div>
      )}
    </>
  );
}

function Exporter({ patients, lib, toast }: { patients: Patient[]; lib: unknown; toast: (m: string) => void }) {
  const [fmt, setFmt] = useState<'xlsx' | 'csv' | 'pdf' | 'json'>('xlsx');
  const [scope, setScope] = useState<string>('todos');
  const [layout, setLayout] = useState<'pacientes' | 'pesagens' | 'dietas'>('pacientes');
  const [cols, setCols] = useState(() => new Set(EXPORT_COLS.filter((c) => c.on).map((c) => c.id)));
  const list = patients.filter((p) => scope === 'todos' || (scope === 'atencao' ? radar(p).level === 'alto' : scope.startsWith('tag:') ? p.tags.includes(scope.slice(4)) : p.stage === scope));
  const tags = [...new Set(patients.flatMap((p) => p.tags))].sort();

  function run() {
    if (!list.length) return toast('Nenhum paciente neste recorte.');
    const name = `salvia-${layout}-${stamp()}`;
    if (fmt === 'json') { save(`salvia-backup-${stamp()}.json`, new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), app: 'Sálvia', patients: list, library: lib }, null, 1)], { type: 'application/json' })); return toast(`Cópia completa de ${list.length} pacientes baixada.`); }
    let headers: string[], rows: (string | number)[][];
    if (layout === 'dietas') {
      // uma linha por alimento: paciente, variação, refeição, opção, quantidade, medida caseira e macros
      headers = ['Nome', 'E-mail', 'Plano', 'Dias', 'Horário', 'Refeição', 'Opção', 'Alimento', 'Quantidade (g ou ml)', 'Medida caseira', 'Kcal', 'Carboidratos (g)', 'Proteínas (g)', 'Gorduras (g)', 'Observação da refeição'];
      const r1 = (v: number) => Math.round(v * 10) / 10;
      rows = list.flatMap((p) => p.plan.variants.flatMap((v) => v.meals.flatMap((m) => [m.items, ...m.options.map((o) => o.items)].flatMap((its, oi) => its.map((it) => {
        const mc = itemMacros(it);
        return [p.name, p.email, v.name, v.days.length === 7 ? 'Todos' : v.days.map((d) => WEEK[d]).join(' '), m.time, m.name, oi === 0 ? 'Principal' : `Opção ${oi + 1}`, it.label || FOOD[it.foodId]?.name || it.foodId, it.g, household(it), Math.round(mc.kcal), r1(mc.cho), r1(mc.ptn), r1(mc.lip), m.note ?? ''];
      })))));
      if (!rows.length) return toast('Nenhum plano alimentar montado neste recorte.');
    } else if (layout === 'pesagens') {
      headers = ['Nome', 'E-mail', 'Telefone', 'Data da medida', 'Peso (kg)'];
      rows = list.flatMap((p) => p.weights.map((w) => [p.name, p.email, p.phone, w.d, w.kg]));
    } else {
      const cs = EXPORT_COLS.filter((c) => cols.has(c.id));
      headers = cs.map((c) => c.label);
      rows = list.map((p) => cs.map((c) => c.get(p)));
    }
    if (fmt === 'xlsx') save(`${name}.xlsx`, writeXlsx(layout === 'pesagens' ? 'Pesagens' : layout === 'dietas' ? 'Dietas' : 'Pacientes', headers, rows));
    else if (fmt === 'csv') save(`${name}.csv`, new Blob([writeCsv(headers, rows)], { type: 'text/csv;charset=utf-8' }));
    else save(`${name}.pdf`, writePdfTable(layout === 'pesagens' ? 'Histórico de pesagens' : layout === 'dietas' ? 'Planos alimentares' : 'Pacientes', `${list.length} pacientes · exportado em ${new Date().toLocaleDateString('pt-BR')} · Aron Girardelli · Nutricionista`, headers, rows.map((r) => r.map((v) => (typeof v === 'number' ? String(v).replace('.', ',') : v)))));
    toast(`${list.length} paciente${list.length === 1 ? '' : 's'} exportado${list.length === 1 ? '' : 's'} em ${fmt.toUpperCase()}.`);
  }

  return (
    <div className="card pad">
      <div className="eyebrow">Exportar pacientes</div>
      <h3 style={{ margin: '4px 0 12px' }}>Leve seus dados para onde quiser</h3>
      <div className="field"><label>Formato</label>
        <div className="io-fmts">
          {([['xlsx', 'Excel', FileSpreadsheet, 'Abre no Excel e no Google Planilhas'], ['csv', 'CSV', FileText, 'Para outros sistemas'], ['pdf', 'PDF', FileText, 'Para imprimir ou arquivar'], ['json', 'Cópia completa', FileJson, 'Tudo, para voltar à Sálvia']] as const).map(([k, l, I, h]) => (
            <button key={k} className={`io-fmt ${fmt === k ? 'on' : ''}`} onClick={() => setFmt(k)}><I size={18} /><b>{l}</b><span className="tiny muted">{h}</span>{fmt === k && <Check size={14} className="io-tick" />}</button>
          ))}
        </div>
      </div>
      <div className="grid g2" style={{ gap: 12 }}>
        <div className="field"><label>Quais pacientes</label>
          <select className="input" value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="todos">Todos ({patients.length})</option>
            <option value="atencao">Precisam de atenção</option>
            <optgroup label="Por etapa">{STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</optgroup>
            {tags.length > 0 && <optgroup label="Por etiqueta">{tags.map((t) => <option key={t} value={`tag:${t}`}>{t}</option>)}</optgroup>}
          </select></div>
        {fmt !== 'json' && <div className="field"><label>Conteúdo</label>
          <div className="seg"><button className={layout === 'pacientes' ? 'on' : ''} onClick={() => setLayout('pacientes')}>Cadastro</button><button className={layout === 'pesagens' ? 'on' : ''} onClick={() => setLayout('pesagens')}>Histórico de peso</button><button className={layout === 'dietas' ? 'on' : ''} onClick={() => setLayout('dietas')}>Dietas</button></div></div>}
      </div>
      {fmt !== 'json' && layout === 'pacientes' && (
        <div className="field"><label>Colunas</label>
          <div className="row wrap" style={{ gap: 6 }}>
            {EXPORT_COLS.map((c) => (
              <button key={c.id} className={`chip ${cols.has(c.id) ? 'on' : ''}`} disabled={c.id === 'name'} onClick={() => { const n = new Set(cols); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); setCols(n); }}>{cols.has(c.id) && <Check size={12} />} {c.label}</button>
            ))}
          </div></div>
      )}
      {fmt === 'json' && <p className="small muted">Pacientes com plano, avaliações, exames, fotos, feedbacks e agenda, mais a sua biblioteca. Importe este arquivo aqui mesmo para restaurar ou levar para outro computador.</p>}
      <button className="btn btn-ink" style={{ marginTop: 6 }} onClick={run}><Download size={15} /> Exportar {list.length} paciente{list.length === 1 ? '' : 's'}</button>
      <p className="tiny muted" style={{ marginBottom: 0 }}>A planilha exportada usa as mesmas colunas da importação: o arquivo volta para a Sálvia sem ajuste.</p>
    </div>
  );
}

