// Revisão das dietas lidas de PDF (Prime Coach e parecidos) antes de virarem plano na Sálvia
import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, Droplets, FileUp, Link2, Sparkles, UtensilsCrossed, X } from 'lucide-react';
import { useStore } from '../store';
import { fmt, WEEK, type Patient } from '../engine';
import { isoDay } from '../clinic';
import { registerFoods } from '../data/library';
import { GROUP_LABEL } from '../data/foods';
import { applyDiet, type DietDoc, type DietPlan } from '../io/diet';
import { norm, toPatient, type Draft } from '../io/patients';

export type DietFile = { file: string; doc: DietDoc; plan: DietPlan; match: string; include: boolean };

// Mesmo nome (sem acento e caixa), ou mesmo primeiro e último nome
export function matchByName(name: string, patients: Patient[]) {
  const n = norm(name), parts = n.split(' ');
  return patients.find((p) => norm(p.name) === n)
    ?? patients.find((p) => { const q = norm(p.name).split(' '); return parts.length > 1 && q[0] === parts[0] && q[q.length - 1] === parts[parts.length - 1]; });
}

export default function DietImport({ diets, setDiets, onDone, onCancel }: {
  diets: DietFile[]; setDiets: (d: DietFile[]) => void;
  onDone: (r: { added: string[]; before: Patient[]; skipped: number; file: string }) => void; onCancel: () => void;
}) {
  const { patients, bulk, updateLib, toast, lib } = useStore();
  const [open, setOpen] = useState<number | null>(diets.length === 1 ? 0 : null);
  const set = (i: number, patch: Partial<DietFile>) => setDiets(diets.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const chosen = diets.filter((d) => d.include);

  function run() {
    const foods = chosen.flatMap((d) => d.plan.foods);
    registerFoods(foods);
    const known = new Set(lib.customFoods.map((f) => f.id));
    const fresh = [...new Map(foods.filter((f) => !known.has(f.id)).map((f) => [f.id, f])).values()];
    if (fresh.length) updateLib((l) => { l.customFoods.push(...fresh); });
    const add: Patient[] = [], upd: Record<string, (p: Patient) => void> = {}, before: Patient[] = [];
    const tag = `Dieta importada ${isoDay(0).split('-').reverse().slice(0, 2).join('/')}`;
    for (const d of chosen) {
      const fill = (p: Patient) => {
        applyDiet(p.plan, d.doc, d.plan, d.file);
        const t = d.doc.totals;
        if (t?.kcal) p.target.kcal = Math.round(t.kcal);
        if (p.weightKg > 0 && t?.ptn) p.target.ptnGkg = Math.round((t.ptn / p.weightKg) * 100) / 100;
        if (p.weightKg > 0 && t?.lip) p.target.lipGkg = Math.round((t.lip / p.weightKg) * 100) / 100;
        if (p.stage === 'aguardando' || p.stage === 'pronto') p.stage = 'atendimento';
        p.tags = [...new Set([...p.tags, tag])];
        const meta = t ? ` Metas do plano original: ${[t.kcal !== undefined && `${Math.round(t.kcal)} kcal`, t.cho !== undefined && `carboidratos ${t.cho} g`, t.ptn !== undefined && `proteínas ${t.ptn} g`, t.lip !== undefined && `gorduras ${t.lip} g`].filter(Boolean).join(' · ')}.` : '';
        p.notes.unshift({ at: isoDay(0), text: `Plano alimentar importado de ${d.file} (${d.doc.source}).${meta}${p.weightKg > 0 ? '' : ' Informe o peso para a Sálvia recalcular as metas por kg.'} Revise e publique para o paciente ver no app.` });
      };
      if (d.match !== 'novo') {
        const cur = patients.find((p) => p.id === d.match);
        if (!cur) continue;
        before.push(structuredClone(cur));
        upd[cur.id] = fill;
      } else {
        const draft: Draft = { key: '', rows: [0], name: d.doc.patientName || d.file.replace(/\.pdf$/i, ''), email: '', phone: '', cpf: '', tags: [], weights: [], notes: [], extras: [], issues: [], warnings: [] };
        const p = toPatient(draft, d.file);
        p.tags.push('Completar cadastro');
        p.stage = 'atendimento';
        fill(p);
        add.push(p);
      }
    }
    bulk(add, upd);
    onDone({ added: add.map((p) => p.id), before, skipped: diets.length - chosen.length, file: chosen.length === 1 ? chosen[0].file : `${chosen.length} dietas` });
    toast(`${chosen.length} dieta${chosen.length === 1 ? '' : 's'} importada${chosen.length === 1 ? '' : 's'}${fresh.length ? ` · ${fresh.length} alimentos novos na sua biblioteca` : ''}.`);
  }

  return (
    <div className="card pad">
      <div className="row between wrap" style={{ gap: 12 }}>
        <div><div className="eyebrow">Dieta em PDF · revisão</div>
          <h3 style={{ margin: '4px 0 0' }}>{diets.length === 1 ? `Plano alimentar de ${diets[0].doc.patientName || diets[0].file}` : `${diets.length} planos alimentares`}</h3>
          <div className="small muted">Refeições, opções, quantidades e macros entram exatamente como foram prescritos. Cada alimento é ligado ao grupo equivalente da Sálvia para as substituições funcionarem.</div></div>
        <button className="btn btn-line btn-sm" onClick={onCancel}><X size={14} /> Cancelar</button>
      </div>

      <div className="diet-list">
        {diets.map((d, i) => {
          const { doc, plan } = d, ck = plan.check, ok = ck.pdf === undefined || Math.abs(ck.pdf - ck.calc) <= Math.max(5, ck.pdf * 0.01);
          const linked = plan.items.filter((x) => x.anchor).length, est = plan.items.filter((x) => x.estimated).length, noM = plan.items.filter((x) => x.noMacros).length;
          const cur = d.match !== 'novo' ? patients.find((p) => p.id === d.match) : undefined;
          const opts = doc.meals.reduce((s, m) => s + m.options.length - 1, 0);
          return (
            <div key={i} className={`diet-card ${d.include ? '' : 'off'}`}>
              <div className="diet-head">
                <input type="checkbox" checked={d.include} onChange={() => set(i, { include: !d.include })} aria-label={`Importar a dieta de ${doc.patientName}`} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="row wrap" style={{ gap: 8 }}><b className="pv">{doc.patientName || 'Paciente sem nome no PDF'}</b><span className="pill line">{doc.source}</span><span className="tiny muted">{d.file}</span></div>
                  <div className="row wrap small muted" style={{ gap: 14, marginTop: 4 }}>
                    <span><UtensilsCrossed size={13} /> {doc.meals.length} refeições{opts ? ` · ${opts} opç${opts === 1 ? 'ão' : 'ões'} de troca` : ''} · {plan.items.length} alimentos</span>
                    <span>{doc.days.length === 7 ? 'Todos os dias' : doc.days.map((x) => WEEK[x]).join(', ')}</span>
                    {plan.water && <span><Droplets size={13} /> {fmt(plan.water, 1)} L/dia</span>}
                    {doc.freeMeal && <span>Refeição livre: {doc.freeMeal}</span>}
                  </div>
                </div>
                <div className={`diet-check ${ok ? 'ok' : 'warn'}`}>
                  {ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                  <div><b className="num">{fmt(ck.calc)} kcal</b><span className="tiny">{ck.pdf === undefined ? 'calculado' : ok ? 'confere com o PDF' : `PDF diz ${fmt(ck.pdf)} kcal`}</span></div>
                </div>
              </div>

              <div className="diet-row">
                <div className="field" style={{ margin: 0, flex: 1, minWidth: 260 }}>
                  <label><Link2 size={12} /> Paciente na Sálvia</label>
                  <select className="input" value={d.match} onChange={(e) => set(i, { match: e.target.value })}>
                    <option value="novo">Cadastrar como novo paciente</option>
                    {[...patients].sort((a, b) => a.name.localeCompare(b.name)).map((p) => <option key={p.id} value={p.id}>{p.name}{p.email ? ` · ${p.email}` : ''}</option>)}
                  </select>
                  <span className="tiny muted">{cur ? (cur.plan.variants.some((v) => v.meals.length) ? `O plano atual de ${cur.name.split(' ')[0]} será substituído por este. O cadastro, as avaliações e o histórico ficam.` : `Encontrado pelo nome. O plano entra na ficha de ${cur.name.split(' ')[0]}.`) : 'Ninguém com este nome. Dica: importe antes a planilha de pacientes do Prime (com e-mail e telefone) e a dieta se liga sozinha pelo nome.'}</span>
                </div>
                <div className="diet-stats">
                  <span><Sparkles size={13} /> {linked} de {plan.items.length} ligados à base da Sálvia</span>
                  <span>{plan.foods.length} alimentos com os valores do PDF na sua biblioteca</span>
                  {est > 0 && <span className="warn-t">{est} medida{est === 1 ? '' : 's'} caseira{est === 1 ? '' : 's'} com gramatura estimada (sem caloria ou peso no PDF)</span>}
                  {noM > 0 && <span className="warn-t">{noM} sem macros no PDF: valores da base da Sálvia</span>}
                </div>
              </div>

              <button className="diet-toggle" onClick={() => setOpen(open === i ? null : i)}><ChevronDown size={14} style={{ transform: open === i ? 'rotate(180deg)' : '' }} /> {open === i ? 'Esconder o plano' : 'Ver o plano como vai ficar'}</button>
              {open === i && (
                <div className="diet-body">
                  {plan.variant.meals.map((m, mi) => {
                    const pm = doc.meals[mi], mk = ck.meals[mi];
                    return (
                      <div key={m.id} className="diet-meal">
                        <div className="row between wrap" style={{ gap: 8 }}>
                          <div><b>{m.time} · {m.name}</b>{m.note && <div className="tiny muted">📝 {m.note}</div>}</div>
                          <span className={`pill ${mk.pdf === undefined || Math.abs(mk.pdf - mk.calc) <= 3 ? '' : 'amber'}`}>{fmt(mk.calc)} kcal{mk.pdf !== undefined && Math.abs(mk.pdf - mk.calc) <= 3 ? ' ✓' : ''}</span>
                        </div>
                        {[m.items, ...m.options.map((o) => o.items)].map((its, oi) => (
                          <div key={oi} className="diet-opt">
                            {m.options.length > 0 && <div className="tiny strong" style={{ color: 'var(--accent-2)' }}>{oi === 0 ? 'Opção 1' : `Opção ${oi + 1} (substitui a refeição)`}</div>}
                            {its.map((it, k) => {
                              const src = pm.options[oi]?.[k], imp = plan.items.find((x) => x.src === src);
                              const f = imp?.food;
                              const kcal = f ? (f.kcal * it.g) / 100 : 0;
                              return (
                                <div key={k} className="diet-item">
                                  <span className="q num">{src ? `${String(src.qty).replace('.', ',')} ${src.unit}` : `${it.g} g`}</span>
                                  <span className="n">{src?.text ?? f?.name}{f && <span className="tiny muted"> · {GROUP_LABEL[f.group].split(',')[0].toLowerCase()}</span>}</span>
                                  <span className="tiny muted num">{it.g} {f?.unit === 'ml' ? 'ml' : 'g'}{imp?.estimated ? ' (estimado)' : ''}</span>
                                  <span className="tiny num" style={{ textAlign: 'right' }}>{fmt(kcal)} kcal</span>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                  {(doc.recommendations.length > 0 || doc.extra.length > 0) && (
                    <div className="grid g2" style={{ gap: 12 }}>
                      {doc.recommendations.length > 0 && <div className="diet-note"><div className="eyebrow">Orientações gerais → plano</div>{doc.recommendations.map((r, k) => <p key={k} className="small">{r}</p>)}</div>}
                      {doc.extra.length > 0 && <div className="diet-note"><div className="eyebrow">Mensagem final → rodapé do plano</div>{doc.extra.map((r, k) => <p key={k} className="small">{r}</p>)}</div>}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="row between wrap" style={{ gap: 12, marginTop: 14 }}>
        <span className="small muted">O plano entra oculto no app do paciente. Você revisa no editor e publica quando quiser.</span>
        <button className="btn btn-primary" disabled={!chosen.length} onClick={run}><FileUp size={15} /> Importar {chosen.length} dieta{chosen.length === 1 ? '' : 's'}</button>
      </div>
    </div>
  );
}
