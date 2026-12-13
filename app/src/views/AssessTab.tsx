import { useState } from 'react';
import { History, Paperclip, Plus, Ruler, Send, Trash2 } from 'lucide-react';
import { useStore } from '../store';
import { toTrash } from '../trash';
import { fmt, uid, type Patient } from '../engine';
import { bodyFatOf, brDate, CIRC, fatClass, FOLDS, isoDay, PROTOCOLS, riskIndicators, shortDate, type Assessment, type Circ, type Fold, type ProtocolId } from '../clinic';
import { Empty, LineChart, Modal, Section, Toggle } from '../ui';

export default function AssessTab({ p, onCompare }: { p: Patient; onCompare: () => void }) {
  const { update, toast } = useStore();
  const [form, setForm] = useState<Assessment | null>(null);
  const list = [...p.assessments].sort((a, b) => a.date.localeCompare(b.date));
  const [selId, setSel] = useState<string | null>(list[list.length - 1]?.id ?? null);
  const sel = list.find((a) => a.id === selId) ?? list[list.length - 1];
  const first = p.name.split(' ')[0];
  const [base, setBase] = useState<'anterior' | 'inicio'>('anterior');
  const [off, setOff] = useState<string[]>([]);
  const charted = list.filter((a) => !off.includes(a.id));
  const comp = (a: Assessment) => { const bf = bodyFatOf(a, p); return { bf, lean: bf == null ? null : a.weightKg * (1 - bf / 100), fat: bf == null ? null : (a.weightKg * bf) / 100 }; };

  const startNew = (date = isoDay(0)) => {
    const last = list[list.length - 1];
    setForm({ id: `as${uid()}`, date, weightKg: p.weightKg, protocol: last?.protocol ?? (p.sex === 'M' ? 'pollock7' : 'pollock3'), folds: {}, circ: {} });
  };

  return (
    <div className="grid" style={{ gap: 18 }}>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn btn-ink" onClick={() => startNew()}><Plus size={15} /> Nova avaliação</button>
        <button className="btn btn-line" onClick={() => { startNew(isoDay(-30)); toast('Ajuste a data para a da avaliação original.'); }}><History size={14} /> Registrar avaliação anterior</button>
        <button className="btn btn-line" onClick={() => { update(p.id, (d) => { d.assessmentRequested = true; }); toast(`Pedido enviado: ${first} registra peso, medidas e fotos pelo app.`); }}><Send size={14} /> {p.assessmentRequested ? 'Avaliação solicitada' : 'Solicitar ao paciente'}</button>
        <button className="btn btn-line" onClick={onCompare}><Ruler size={14} /> Comparar fotos</button>
      </div>

      {list.length === 0 ? (
        <div className="card pad"><Empty icon={<Ruler size={22} />} eyebrow="Primeira avaliação" title={`${first} ainda não tem avaliações`} why="Comece pela primeira medição: peso, dobras ou circunferências, ou o valor do laudo de bioimpedância. Se já tinha medidas de antes, registre com a data original para a evolução fazer sentido." action={<><button className="btn btn-ink btn-sm" onClick={() => startNew()}><Plus size={13} /> Nova avaliação</button><button className="btn btn-line btn-sm" onClick={() => startNew(isoDay(-30))}><History size={13} /> Registrar anterior</button></>} /></div>
      ) : (
        <>
          <div className="card" style={{ overflowX: 'auto' }}>
            <table className="t">
              <thead><tr><th title="Entra no gráfico de evolução">Gráfico</th><th>Data</th><th>Protocolo</th><th className="r">Peso</th><th className="r">% gordura</th><th className="r">Massa magra</th><th className="r">Massa gorda</th><th className="r">Cintura</th><th className="r">Quadril</th><th /></tr></thead>
              <tbody>
                {list.map((a, i) => {
                  const c = comp(a), prev = i ? comp(list[i - 1]) : null;
                  const dl = (x: number | null, y: number | null | undefined, inv = false) => (x != null && y != null ? <span className={`tiny ${(x - y) * (inv ? -1 : 1) > 0 ? 'up' : 'down'}`}> {x - y > 0 ? '+' : ''}{fmt(x - y, 1)}</span> : null);
                  return (
                    <tr key={a.id} style={{ cursor: 'pointer', background: sel?.id === a.id ? 'var(--sage-50)' : undefined }} onClick={() => setSel(a.id)}>
                      <td onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Mostrar ${brDate(a.date)} no gráfico`} checked={!off.includes(a.id)} onChange={() => setOff(off.includes(a.id) ? off.filter((x) => x !== a.id) : [...off, a.id])} /></td>
                      <td><b>{brDate(a.date)}</b>{a.attachment && <Paperclip size={12} style={{ marginLeft: 6 }} />}</td>
                      <td className="small muted">{PROTOCOLS[a.protocol].name}</td>
                      <td className="r num">{fmt(a.weightKg, 1)} kg{prev && dl(a.weightKg, list[i - 1].weightKg, p.goal === 'ganho')}</td>
                      <td className="r num strong">{c.bf == null ? '—' : `${fmt(c.bf, 1)}%`}{prev && dl(c.bf, prev.bf, true)}</td>
                      <td className="r num">{c.lean == null ? '—' : `${fmt(c.lean, 1)} kg`}{prev && dl(c.lean, prev.lean)}</td>
                      <td className="r num">{c.fat == null ? '—' : `${fmt(c.fat, 1)} kg`}{prev && dl(c.fat, prev.fat, true)}</td>
                      <td className="r num">{a.circ.cintura ? `${fmt(a.circ.cintura, 1)}` : '—'}{prev && dl(a.circ.cintura ?? null, list[i - 1].circ.cintura, true)}</td>
                      <td className="r num">{a.circ.quadril ? `${fmt(a.circ.quadril, 1)}` : '—'}</td>
                      <td className="r"><button className="icon-btn" title="Excluir" onClick={(e) => { e.stopPropagation(); update(p.id, (d) => { toTrash(d, 'avaliacao', `Avaliação de ${brDate(a.date)}`, a); d.assessments = d.assessments.filter((x) => x.id !== a.id); }); toast('Avaliação movida para a lixeira. Dá para restaurar por 30 dias em Conta › Lixeira.'); }}><Trash2 size={13} /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {sel && (() => {
            const c = comp(sel);
            const cls = c.bf != null ? fatClass(c.bf, p.sex) : null;
            const firstA = list[0];
            return (
              <div className="grid g-main">
                <div className="grid" style={{ alignContent: 'start' }}>
                  <Section title={`Avaliação de ${brDate(sel.date)}`} sub={PROTOCOLS[sel.protocol].note}>
                    <div className="grid g4" style={{ gap: 10 }}>
                      <div className="kv"><span className="tiny">Peso</span><b className="num">{fmt(sel.weightKg, 1)} kg</b></div>
                      <div className="kv"><span className="tiny">% gordura</span><b className="num">{c.bf == null ? '—' : `${fmt(c.bf, 1)}%`}</b>{cls && <span className={`pill ${cls.c}`}>{cls.l}</span>}</div>
                      <div className="kv"><span className="tiny">Massa magra</span><b className="num">{c.lean == null ? '—' : `${fmt(c.lean, 1)} kg`}</b></div>
                      <div className="kv"><span className="tiny">IMC</span><b className="num">{fmt(sel.weightKg / (p.heightCm / 100) ** 2, 1)}</b></div>
                    </div>
                    <div className="grid g2" style={{ marginTop: 14 }}>
                      <div>
                        <div className="tiny strong muted" style={{ marginBottom: 4 }}>DOBRAS (mm)</div>
                        {Object.keys(sel.folds).length === 0 ? <div className="small muted">Sem dobras neste protocolo.</div> : (
                          <table className="t"><tbody>{(Object.entries(sel.folds) as [Fold, number][]).map(([k, v]) => <tr key={k}><td>{FOLDS[k]}</td><td className="r num">{fmt(v, 1)}</td></tr>)}
                            <tr><td><b>Soma</b></td><td className="r num strong">{fmt(Object.values(sel.folds).reduce((s, v) => s + (v ?? 0), 0), 1)}</td></tr></tbody></table>
                        )}
                      </div>
                      <div>
                        <div className="tiny strong muted" style={{ marginBottom: 4 }}>CIRCUNFERÊNCIAS (cm)</div>
                        <table className="t"><tbody>{(Object.entries(sel.circ) as [Circ, number][]).map(([k, v]) => {
                          const f0 = firstA.circ[k];
                          return <tr key={k}><td>{CIRC[k]}</td><td className="r num">{fmt(v, 1)}{f0 != null && firstA.id !== sel.id && <span className="tiny muted"> ({v - f0 > 0 ? '+' : ''}{fmt(v - f0, 1)})</span>}</td></tr>;
                        })}</tbody></table>
                      </div>
                    </div>
                    {sel.attachment && <div className="small" style={{ marginTop: 10 }}><Paperclip size={13} /> Anexo: {sel.attachment}</div>}
                  </Section>
                  {list.length > 1 && (() => {
                    const idx = list.findIndex((a) => a.id === sel.id);
                    const b = base === 'anterior' ? list[idx - 1] : list[0];
                    if (!b || b.id === sel.id) return <Section title="Comparar"><div className="small muted">{base === 'anterior' ? 'Esta é a primeira avaliação: escolha uma mais recente para comparar com a anterior.' : 'Esta é a primeira avaliação: escolha uma mais recente para ver o tempo total.'}</div></Section>;
                    const cb = comp(b), dias = Math.round((Date.parse(sel.date) - Date.parse(b.date)) / 864e5);
                    const sumF = (a: Assessment) => Object.values(a.folds).reduce((s2, v) => s2 + (v ?? 0), 0);
                    const rows: [string, number | null, number | null, string, 'up' | 'down' | 'none'][] = [
                      ['Peso', sel.weightKg, b.weightKg, 'kg', p.goal === 'ganho' ? 'up' : p.goal === 'perda' ? 'down' : 'none'],
                      ['% de gordura', c.bf, cb.bf, '%', 'down'],
                      ['Massa magra', c.lean, cb.lean, 'kg', 'up'],
                      ['Massa gorda', c.fat, cb.fat, 'kg', 'down'],
                      ['Cintura', sel.circ.cintura ?? null, b.circ.cintura ?? null, 'cm', 'down'],
                      ['Quadril', sel.circ.quadril ?? null, b.circ.quadril ?? null, 'cm', 'none'],
                      ...(sel.protocol === b.protocol && Object.keys(sel.folds).length ? [['Soma das dobras', sumF(sel), sumF(b), 'mm', 'down'] as [string, number, number, string, 'down']] : []),
                    ];
                    return (
                      <Section title="Comparar" sub={`${brDate(b.date)} → ${brDate(sel.date)} · ${dias} dias`} right={
                        <div className="seg"><button className={base === 'anterior' ? 'on' : ''} onClick={() => setBase('anterior')}>Avaliação anterior</button><button className={base === 'inicio' ? 'on' : ''} onClick={() => setBase('inicio')}>Tempo total</button></div>}>
                        <div className="grid g3" style={{ gap: 10 }}>
                          {rows.filter((r) => r[1] != null && r[2] != null).map(([l, v, v0, u, good]) => {
                            const dlt = v! - v0!, ok = good === 'none' || Math.abs(dlt) < 0.05 ? '' : (dlt > 0) === (good === 'up') ? 'good' : 'bad';
                            return <div key={l} className={`kv cmp ${ok}`}><span className="tiny">{l}</span><b className="num">{dlt > 0 ? '+' : ''}{fmt(dlt, 1)} {u}</b><span className="tiny muted num">{fmt(v0!, 1)} → {fmt(v!, 1)}</span></div>;
                          })}
                        </div>
                        {sel.protocol !== b.protocol && <div className="tiny muted" style={{ marginTop: 8 }}>Protocolos diferentes ({PROTOCOLS[b.protocol].name} → {PROTOCOLS[sel.protocol].name}): compare o % de gordura com cautela.</div>}
                      </Section>
                    );
                  })()}
                </div>
                <div className="grid" style={{ alignContent: 'start' }}>
                  <Section title="Indicadores de risco" sub="OMS (cintura, RCQ) e relação cintura/estatura">
                    {riskIndicators(sel, p).length === 0 && <div className="small muted">Meça cintura e quadril para ver os indicadores.</div>}
                    {riskIndicators(sel, p).map((r) => (
                      <div key={r.k} className="row between small" style={{ padding: '8px 0', borderTop: '1px solid var(--line-2)' }}>
                        <span>{r.k} <b className="num">{r.v}</b></span><span className={`pill ${r.c}`}>{r.l}</span>
                      </div>
                    ))}
                  </Section>
                  {charted.length > 1 && (
                    <Section title="Evolução" sub={off.length ? `${charted.length} de ${list.length} avaliações no gráfico` : undefined}>
                      <div className="tiny muted">% de gordura</div>
                      <LineChart points={charted.filter((a) => comp(a).bf != null).map((a) => ({ x: shortDate(a.date), y: Math.round(comp(a).bf! * 10) / 10 }))} unit="%" h={150} />
                      {charted.some((a) => a.circ.cintura) && <><div className="tiny muted" style={{ marginTop: 8 }}>Cintura (cm)</div><LineChart points={charted.filter((a) => a.circ.cintura).map((a) => ({ x: shortDate(a.date), y: a.circ.cintura! }))} unit="cm" h={150} /></>}
                    </Section>
                  )}
                </div>
              </div>
            );
          })()}
        </>
      )}

      {form && <AssessForm p={p} a={form} setA={setForm} onClose={() => setForm(null)} onSave={(a, sync) => {
        const bf = bodyFatOf(a, p);
        update(p.id, (d) => {
          d.assessments.push(a);
          d.assessmentRequested = false;
          if (sync) {
            d.weightKg = a.weightKg; if (bf != null) d.bodyFat = Math.round(bf * 10) / 10;
            d.weights.push({ d: shortDate(a.date), kg: a.weightKg });
          }
        });
        setSel(a.id); setForm(null);
        toast(sync ? 'Avaliação salva. Peso e % de gordura do paciente atualizados (as metas recalculam).' : 'Avaliação salva.');
      }} />}
    </div>
  );
}

function AssessForm({ p, a, setA, onClose, onSave }: { p: Patient; a: Assessment; setA: (a: Assessment) => void; onClose: () => void; onSave: (a: Assessment, sync: boolean) => void }) {
  const [sync, setSync] = useState(true);
  const pr = PROTOCOLS[a.protocol];
  const need = pr.folds(p.sex);
  const needC = pr.circ?.(p.sex) ?? [];
  const bf = bodyFatOf(a, p);
  const numIn = (val: number | undefined, on: (v: number | undefined) => void, hl = false) => (
    <input className="input num" type="number" step="0.1" min={0} value={val ?? ''} style={hl ? { borderColor: 'var(--gold)', boxShadow: '0 0 0 3px var(--gold-soft)' } : undefined} onChange={(e) => on(e.target.value === '' ? undefined : Number(e.target.value))} />
  );
  return (
    <Modal wide title="Nova avaliação" sub={`${p.name} · ${p.sex === 'F' ? 'feminino' : 'masculino'}, ${p.age} anos, ${fmt(p.heightCm)} cm. Campos em dourado são exigidos pelo protocolo.`} onClose={onClose}
      foot={<><span className="small muted" style={{ marginRight: 'auto' }}>{bf == null ? 'Preencha as medidas do protocolo para calcular o % de gordura.' : <>Resultado: <b className="num">{fmt(bf, 1)}% de gordura</b> · massa magra {fmt(a.weightKg * (1 - bf / 100), 1)} kg</>}</span>
        <button className="btn btn-line" onClick={onClose}>Cancelar</button><button className="btn btn-ink" disabled={!a.weightKg} onClick={() => onSave(a, sync)}>Salvar avaliação</button></>}>
      <div className="fgrid">
        <div className="field"><label>Data</label><input className="input" type="date" value={a.date} onChange={(e) => setA({ ...a, date: e.target.value })} /></div>
        <div className="field"><label>Peso (kg)</label>{numIn(a.weightKg, (v) => setA({ ...a, weightKg: v ?? 0 }), true)}</div>
        <div className="field" style={{ gridColumn: 'span 2' }}><label>Protocolo de composição corporal</label>
          <select className="input" value={a.protocol} onChange={(e) => setA({ ...a, protocol: e.target.value as ProtocolId })}>{(Object.keys(PROTOCOLS) as ProtocolId[]).map((k) => <option key={k} value={k}>{PROTOCOLS[k].name}</option>)}</select>
        </div>
      </div>
      <div className="tiny muted">{pr.note}</div>
      {a.protocol === 'bio' && <div className="fgrid"><div className="field"><label>% de gordura do laudo</label>{numIn(a.bioFat, (v) => setA({ ...a, bioFat: v }), true)}</div></div>}
      {a.protocol !== 'bio' && a.protocol !== 'navy' && (
        <div>
          <div className="tiny strong muted" style={{ marginBottom: 6 }}>DOBRAS CUTÂNEAS (mm) · média de 3 medidas no lado direito</div>
          <div className="fgrid">{(Object.keys(FOLDS) as Fold[]).map((k) => <div className="field" key={k}><label>{FOLDS[k]}</label>{numIn(a.folds[k], (v) => setA({ ...a, folds: { ...a.folds, [k]: v } }), need.includes(k))}</div>)}</div>
        </div>
      )}
      <div>
        <div className="tiny strong muted" style={{ marginBottom: 6 }}>CIRCUNFERÊNCIAS (cm) · nenhuma é obrigatória, exceto no protocolo da Marinha</div>
        <div className="fgrid">{(Object.keys(CIRC) as Circ[]).map((k) => <div className="field" key={k}><label>{CIRC[k]}</label>{numIn(a.circ[k], (v) => setA({ ...a, circ: { ...a.circ, [k]: v } }), needC.includes(k))}</div>)}</div>
      </div>
      <div className="grid g2" style={{ gap: 12 }}>
        <div className="field"><label>Anexo (laudo de bioimpedância, DEXA…) · opcional</label>
          <input className="input" type="file" accept="application/pdf,image/*" onChange={(e) => setA({ ...a, attachment: e.target.files?.[0]?.name })} />
        </div>
        <Toggle on={sync} onChange={setSync} label="Atualizar peso e % de gordura do paciente" hint="Recalcula metas, equações e a curva de peso" />
      </div>
    </Modal>
  );
}
