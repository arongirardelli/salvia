import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FOOD, GROUP_LABEL, type Group } from '../data/foods';
import { fmt, household, sumItems, variantTotals, type Patient } from '../engine';
import { describeItem, PORTION, portionExamples } from '../clinic';
import { Logo } from '../ui';
import { useStore } from '../store';
import { DEFAULT_BRAND } from '../data/library';

const DAYL = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

// Versão para imprimir / salvar em PDF (usa o diálogo de impressão do navegador)
export default function PlanPrint({ p, onDone }: { p: Patient; onDone: () => void }) {
  useEffect(() => {
    const done = () => onDone();
    window.addEventListener('afterprint', done);
    const t = window.setTimeout(() => window.print(), 150);
    return () => { window.clearTimeout(t); window.removeEventListener('afterprint', done); };
  }, [onDone]);
  const eq = p.plan.mode === 'equivalentes';
  const b = useStore().lib.brand ?? DEFAULT_BRAND;
  return createPortal(
    <div className="print-doc">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `3px solid ${b.color}`, paddingBottom: 8 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Logo size={34} /><div><h1 style={{ margin: 0 }}>{p.plan.name}</h1><div>{p.name} · {p.age} anos · {fmt(p.weightKg, 1)} kg</div></div></div>
        <div style={{ textAlign: 'right' }}>{b.name}<br />{b.reg}<br />Versão {p.plan.version || 'rascunho'} · {new Date().toLocaleDateString('pt-BR')}</div>
      </div>
      {p.plan.notes && <><h2>Orientações gerais</h2><p>{p.plan.notes}</p></>}
      <p><b>Água:</b> {fmt(p.plan.waterL, 1)} L por dia{p.plan.freeMeal ? <> · <b>Refeição livre:</b> {p.plan.freeMeal}</> : null}</p>
      {p.plan.variants.map((v) => {
        const t = variantTotals(v);
        return (
          <div key={v.id} style={b.pageBreak ? { breakBefore: 'page' } : undefined}>
            <h2>{v.name} <span style={{ fontWeight: 400, fontSize: 12 }}>({v.days.map((d) => DAYL[d]).join(', ') || 'sem dias definidos'}){eq ? '' : ` · ${fmt(t.kcal)} kcal · C ${fmt(t.cho)} g · P ${fmt(t.ptn)} g · G ${fmt(t.lip)} g`}</span></h2>
            {v.meals.map((m) => (
              <div key={m.id} className="pb">
                <h3 style={{ borderLeft: `4px solid ${b.color}`, paddingLeft: 8 }}>{m.time} · {m.name}{eq ? '' : ` (${fmt(sumItems(m.items).kcal)} kcal)`}</h3>
                {eq ? (
                  <table><tbody>{(Object.entries(p.plan.portions[v.id]?.[m.id] ?? {}) as [Group, number][]).map(([g, n]) => (
                    <tr key={g}><td style={{ width: '32%' }}><b>{fmt(n, 1)} porção(ões) de {GROUP_LABEL[g].toLowerCase()}</b></td><td>escolha 1: {portionExamples(g, n, p.rules, m.items.map((i) => i.foodId), 5, m.kind).map((x) => `${x.food.name} ${x.g} g (${x.hh})`).join(' · ')}</td></tr>
                  ))}</tbody></table>
                ) : (
                  <table><tbody>{m.items.map((it, i) => (
                    <tr key={i}><td style={{ width: '50%' }}>{describeItem(it)}{p.rules.freeFoods.includes(it.foodId) ? ' (à vontade)' : ''}</td><td>{household(it)}</td><td>{it.g} {FOOD[it.foodId]?.unit ?? 'g'}</td></tr>
                  ))}</tbody></table>
                )}
                {!eq && m.options.map((o, oi) => (
                  <div key={o.id}><i>Ou (opção {oi + 2}):</i> {o.items.map((it) => `${describeItem(it)} ${household(it)} (${it.g} ${FOOD[it.foodId]?.unit ?? "g"})`).join(' · ')}</div>
                ))}
                {m.note && <p><i>Obs.: {m.note}</i></p>}
              </div>
            ))}
          </div>
        );
      })}
      {eq && <p style={{ fontSize: 10 }}>1 porção = {(Object.keys(PORTION) as Group[]).map((g) => `${GROUP_LABEL[g].split(',')[0]}: ${PORTION[g]!.hint}`).join(' · ')}.</p>}
      {p.plan.supplements && <div className="pb"><h2>Suplementos e manipulados</h2><p>{p.plan.supplements}</p></div>}
      {p.plan.footer && <div className="pb"><h2>Informações adicionais</h2><p>{p.plan.footer}</p></div>}
      <div className="pb" style={{ marginTop: 26, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: `1px solid ${b.color}`, paddingTop: 8, fontSize: 10, color: '#555' }}>
        <div>{b.name} · {b.reg}<br />{b.contact}<br />{b.footer}</div>
        <div style={{ textAlign: 'center' }}><div style={{ fontFamily: 'Fraunces, serif', fontStyle: 'italic', fontSize: 18, color: '#222' }}>{b.signature}</div><div style={{ borderTop: '1px solid #999', paddingTop: 2 }}>assinatura</div></div>
      </div>
      <p style={{ marginTop: 10, fontSize: 10, color: '#666' }}>Plano individual, elaborado para {p.name}. Não compartilhe. Gerado pela Sálvia.</p>
    </div>,
    document.body,
  );
}
