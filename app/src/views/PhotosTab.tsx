import { useRef, useState } from 'react';
import { Camera, Columns2, Download, ImageOff, Lock, Plus, SplitSquareHorizontal, Trash2, Upload } from 'lucide-react';
import { useStore } from '../store';
import { toTrash } from '../trash';
import { fmt, uid, type Patient } from '../engine';
import { bodyFatOf, brDate, composeComparison, compressImage, daysBetween, download, isoDay, POSES, type Photo, type Pose } from '../clinic';
import { Modal, Section, Toggle } from '../ui';

export default function PhotosTab({ p, compare: startCompare = false }: { p: Patient; compare?: boolean }) {
  const { update, toast } = useStore();
  const dates = [...new Set(p.photos.map((x) => x.date))].sort();
  const [mode, setMode] = useState<'galeria' | 'comparar'>(startCompare && dates.length > 1 ? 'comparar' : 'galeria');
  const [a, setA] = useState(dates[0] ?? '');
  const [b, setB] = useState(dates[dates.length - 1] ?? '');
  const [view, setView] = useState<'lado' | 'deslizar'>('lado');
  const [pose, setPose] = useState<Pose | 'todas'>('todas');
  const [hideFace, setHideFace] = useState(true);
  const [consent, setConsent] = useState(false);
  const [upload, setUpload] = useState(false);
  const first = p.name.split(' ')[0];
  const get = (d: string, ps: Pose) => p.photos.find((x) => x.date === d && x.pose === ps);

  // Métricas mais próximas de cada data (avaliação ou pesagem)
  const near = (d: string) => {
    const as = [...p.assessments].sort((x, y) => Math.abs(daysBetween(x.date, d)) - Math.abs(daysBetween(y.date, d)))[0];
    const ok = as && Math.abs(daysBetween(as.date, d)) <= 10;
    return { kg: ok ? as.weightKg : null, bf: ok ? bodyFatOf(as, p) : null, waist: ok ? as.circ.cintura ?? null : null, hip: ok ? as.circ.quadril ?? null : null };
  };
  const ma = near(a), mb = near(b);
  const delta = (x: number | null, y: number | null, u: string, d = 1) => (x != null && y != null ? `${y - x > 0 ? '+' : ''}${fmt(y - x, d)} ${u}` : '—');

  const exportPair = async (ps: Pose, format: 'post' | 'wide') => {
    const pa = get(a, ps), pb = get(b, ps);
    if (!pa || !pb) return toast('Faltam fotos dessa posição em uma das datas.');
    const caption = `${daysBetween(a, b)} dias · ${delta(ma.kg, mb.kg, 'kg')}${ma.waist && mb.waist ? ` · cintura ${delta(ma.waist, mb.waist, 'cm')}` : ''}`;
    const url = await composeComparison(pa, pb, { format, hideFace, caption });
    download(url, `comparativo-${first.toLowerCase()}-${ps}-${format}.png`);
    toast(format === 'post' ? 'Imagem 4:5 pronta para post (1080×1350).' : 'Comparativo baixado.');
  };

  return (
    <div className="grid" style={{ gap: 18 }}>
      <div className="row between wrap">
        <div className="seg">
          <button className={mode === 'galeria' ? 'on' : ''} onClick={() => setMode('galeria')}>Galeria ({dates.length} {dates.length === 1 ? 'data' : 'datas'})</button>
          <button className={mode === 'comparar' ? 'on' : ''} onClick={() => dates.length > 1 ? setMode('comparar') : toast('São necessárias fotos de pelo menos 2 datas.')}>Comparar</button>
        </div>
        <button className="btn btn-ink" onClick={() => setUpload(true)}><Plus size={15} /> Adicionar fotos</button>
      </div>

      {dates.length === 0 && (
        <div className="card pad" style={{ textAlign: 'center', padding: 36 }}>
          <Camera size={28} color="var(--gold)" />
          <h3 style={{ marginTop: 8 }}>Sem fotos ainda</h3>
          <p className="muted small" style={{ maxWidth: 460, margin: '6px auto 14px' }}>Envie as fotos da consulta ou peça para {first} enviar pelo app (frente, lados e costas, mesma luz e mesma roupa). Elas ficam visíveis só para você.</p>
          <button className="btn btn-line" onClick={() => setUpload(true)}><Upload size={14} /> Enviar fotos</button>
        </div>
      )}

      {mode === 'galeria' && [...dates].reverse().map((d) => (
        <Section key={d} title={brDate(d)} sub={`${p.photos.filter((x) => x.date === d).length} fotos${near(d).kg ? ` · ${fmt(near(d).kg!, 1)} kg` : ''}`}>
          <div className="photo-grid">
            {POSES.map((ps) => {
              const ph = get(d, ps.id);
              return (
                <div key={ps.id} className="photo">
                  {ph ? <img src={ph.src} alt={ps.label} /> : <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: 'var(--faint)' }}><ImageOff size={20} /></div>}
                  <span className="cap">{ps.label}</span>
                  {ph && <button className="del" title="Excluir foto" onClick={() => { update(p.id, (x) => { toTrash(x, 'foto', `Foto de ${brDate(ph.date)}`, ph); x.photos = x.photos.filter((y) => y.id !== ph.id); }); toast('Foto movida para a lixeira (30 dias).'); }}><Trash2 size={13} /></button>}
                </div>
              );
            })}
          </div>
        </Section>
      ))}

      {mode === 'comparar' && dates.length > 1 && (
        <>
          <div className="card pad">
            <div className="row wrap" style={{ gap: 12, alignItems: 'flex-end' }}>
              <div className="field"><label>Antes</label><select className="input" value={a} onChange={(e) => setA(e.target.value)}>{dates.map((d) => <option key={d} value={d} disabled={d >= b}>{brDate(d)}</option>)}</select></div>
              <div className="field"><label>Depois</label><select className="input" value={b} onChange={(e) => setB(e.target.value)}>{dates.map((d) => <option key={d} value={d} disabled={d <= a}>{brDate(d)}</option>)}</select></div>
              <div className="field"><label>Posição</label><select className="input" value={pose} onChange={(e) => setPose(e.target.value as Pose | 'todas')}><option value="todas">Todas</option>{POSES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></div>
              <div className="seg">
                <button className={view === 'lado' ? 'on' : ''} onClick={() => setView('lado')}><Columns2 size={13} /> Lado a lado</button>
                <button className={view === 'deslizar' ? 'on' : ''} onClick={() => setView('deslizar')}><SplitSquareHorizontal size={13} /> Deslizar</button>
              </div>
            </div>
            <div className="grid g4" style={{ gap: 10, marginTop: 14 }}>
              <div className="kv"><span className="tiny">Intervalo</span><b className="num">{daysBetween(a, b)} dias</b></div>
              <div className="kv"><span className="tiny">Peso</span><b className="num">{delta(ma.kg, mb.kg, 'kg')}</b></div>
              <div className="kv"><span className="tiny">% gordura</span><b className="num">{delta(ma.bf, mb.bf, 'p.p.')}</b></div>
              <div className="kv"><span className="tiny">Cintura · quadril</span><b className="num">{delta(ma.waist, mb.waist, 'cm')} · {delta(ma.hip, mb.hip, 'cm')}</b></div>
            </div>
            <div className="grid g2" style={{ gap: 10, marginTop: 12 }}>
              <Toggle on={hideFace} onChange={setHideFace} label="Ocultar rosto" hint="Recomendado para enviar ou publicar (LGPD)" />
              <Toggle on={consent} onChange={setConsent} label={`${first} autorizou o uso da imagem`} hint="Necessário para gerar a versão de post 4:5" />
            </div>
          </div>
          {(pose === 'todas' ? POSES.map((x) => x.id) : [pose]).map((ps) => (
            <div key={ps} className="card pad">
              <div className="row between wrap" style={{ marginBottom: 12 }}>
                <span className="pill ink">{POSES.find((x) => x.id === ps)!.label}</span>
                <div className="row" style={{ gap: 8 }}>
                  <button className="btn btn-line btn-sm" onClick={() => exportPair(ps, 'wide')}><Download size={13} /> Baixar comparativo</button>
                  <button className="btn btn-ink btn-sm" disabled={!consent} title={consent ? '' : 'Marque a autorização de uso da imagem'} onClick={() => exportPair(ps, 'post')}>{consent ? null : <Lock size={12} />} Formato post 4:5</button>
                </div>
              </div>
              {view === 'lado' ? (
                <div className="compare" style={{ maxWidth: 640, margin: '0 auto' }}>
                  {[a, b].map((d, i) => {
                    const ph = get(d, ps);
                    return (
                      <div key={d}>
                        <div className="small strong" style={{ textAlign: 'center', marginBottom: 6 }}>{brDate(d)} <span className="muted">· {i ? 'Depois' : 'Antes'}</span></div>
                        <div className="photo">{ph ? <img src={ph.src} alt="" /> : <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: 'var(--faint)' }} className="small">Foto não disponível</div>}{hideFace && ph && <div className="face-mask">rosto oculto</div>}</div>
                      </div>
                    );
                  })}
                </div>
              ) : <Wipe a={get(a, ps)} b={get(b, ps)} hideFace={hideFace} labels={[brDate(a), brDate(b)]} />}
            </div>
          ))}
        </>
      )}

      {upload && <UploadModal p={p} onClose={() => setUpload(false)} onSave={(list) => {
        update(p.id, (d) => { d.photos = [...d.photos.filter((x) => !list.some((y) => y.date === x.date && y.pose === x.pose)), ...list]; d.assessmentRequested = false; });
        setUpload(false); toast(`${list.length} foto(s) salvas.`);
      }} />}
    </div>
  );
}

// Antes × depois sobrepostos, com divisor arrastável
function Wipe({ a, b, hideFace, labels }: { a?: Photo; b?: Photo; hideFace: boolean; labels: [string, string] }) {
  const [x, setX] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  const move = (clientX: number) => { const r = ref.current!.getBoundingClientRect(); setX(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100))); };
  if (!a || !b) return <div className="empty small">Falta foto desta posição em uma das datas.</div>;
  return (
    <div ref={ref} className="wipe" onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e.clientX); }} onPointerMove={(e) => e.buttons && move(e.clientX)}>
      <img src={b.src} alt="depois" />
      <img src={a.src} alt="antes" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} />
      {hideFace && <div className="face-mask">rosto oculto</div>}
      <div className="bar" style={{ left: `${x}%` }} /><div className="knob" style={{ left: `${x}%` }}>⇆</div>
      <span className="pill ink" style={{ position: 'absolute', left: 8, bottom: 8 }}>Antes · {labels[0]}</span>
      <span className="pill ink" style={{ position: 'absolute', right: 8, bottom: 8 }}>Depois · {labels[1]}</span>
    </div>
  );
}

function UploadModal({ p, onClose, onSave }: { p: Patient; onClose: () => void; onSave: (l: Photo[]) => void }) {
  const [date, setDate] = useState(isoDay(0));
  const [files, setFiles] = useState<Partial<Record<Pose, string>>>({});
  const [busy, setBusy] = useState(false);
  const pick = async (ps: Pose, f?: File) => { if (!f) return; setBusy(true); try { const src = await compressImage(f); setFiles((x) => ({ ...x, [ps]: src })); } finally { setBusy(false); } };
  const list = (Object.entries(files) as [Pose, string][]).map(([pose, src]) => ({ id: `ph${uid()}`, date, pose, src }));
  return (
    <Modal wide title="Adicionar fotos" sub={`${p.name} · use a mesma luz, distância e roupa em todas as datas`} onClose={onClose}
      foot={<><span className="tiny muted" style={{ marginRight: 'auto' }}>As fotos são reduzidas para ~900 px e ficam salvas só neste navegador (demo).</span><button className="btn btn-line" onClick={onClose}>Cancelar</button><button className="btn btn-ink" disabled={!list.length || busy} onClick={() => onSave(list)}>Salvar {list.length || ''} foto(s)</button></>}>
      <div className="field" style={{ maxWidth: 200 }}><label>Data das fotos</label><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      <div className="photo-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {POSES.map((ps) => (
          <label key={ps.id} className="photo" style={{ cursor: 'pointer' }}>
            {files[ps.id] ? <img src={files[ps.id]} alt="" /> : <div style={{ height: '100%', display: 'grid', placeItems: 'center', textAlign: 'center', color: 'var(--muted)' }} className="small"><div><Upload size={18} /><br />{ps.label}</div></div>}
            <span className="cap">{ps.label}</span>
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => pick(ps.id, e.target.files?.[0])} />
          </label>
        ))}
      </div>
    </Modal>
  );
}
