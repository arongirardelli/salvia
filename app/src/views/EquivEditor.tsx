import { CheckCircle2, Info, Minus, Plus, RefreshCcw } from 'lucide-react';
import { useStore } from '../store';
import { GROUP_LABEL, type Group } from '../data/foods';
import { fmt, type Patient } from '../engine';
import { mealToPortions, PORTION, PORTION_GROUPS, portionExamples, portionsTotals, type Portions } from '../clinic';
import { pend } from '../targets';

// Modo "por equivalentes": o nutri prescreve porções por grupo; o paciente escolhe o alimento
// dentro do grupo e o app mostra a quantidade equivalente (mesmo macro-âncora das trocas).
export default function EquivEditor({ p, vid }: { p: Patient; vid: string }) {
  const { update, toast } = useStore();
  const v = p.plan.variants.find((x) => x.id === vid)!;
  const por = (mid: string): Portions => p.plan.portions[vid]?.[mid] ?? {};
  const has = v.meals.some((m) => Object.keys(por(m.id)).length > 0);
  const first = p.name.split(' ')[0];

  const setPor = (mid: string, g: Group, n: number) => update(p.id, (d) => {
    d.plan.portions[vid] ??= {};
    const cur = (d.plan.portions[vid][mid] ??= {});
    if (n <= 0) delete cur[g]; else cur[g] = n;
    const m = v.meals.find((x) => x.id === mid)!;
    pend(d.plan, `por:${vid}:${mid}:${g}`, `${v.name} · ${m.name}: ${GROUP_LABEL[g].split(',')[0]} → ${fmt(n, 1)} porção(ões)`);
  });
  const generate = () => {
    update(p.id, (d) => {
      d.plan.portions[vid] = Object.fromEntries(v.meals.map((m) => [m.id, mealToPortions(m, d.rules.freeFoods)]));
      pend(d.plan, `por:${vid}:gen`, `${v.name}: porções geradas a partir do plano por alimentos`);
    });
    toast('Porções calculadas a partir das gramaturas prescritas (arredondadas para ½ porção).');
  };
  const activate = () => {
    // Calculado antes do update (o updater do React roda depois e pode rodar 2x)
    const gen = p.plan.mode === 'equivalentes' ? [] : p.plan.variants.filter((dv) => dv.meals.some((m) => !Object.keys(p.plan.portions[dv.id]?.[m.id] ?? {}).length)).map((dv) => dv.name);
    update(p.id, (d) => {
      d.plan.mode = d.plan.mode === 'equivalentes' ? 'alimentos' : 'equivalentes';
      if (d.plan.mode === 'equivalentes') for (const dv of d.plan.variants) {
        // Toda variação precisa de porções: as que faltam são geradas das gramaturas prescritas
        const cur = (d.plan.portions[dv.id] ??= {});
        const miss = dv.meals.filter((m) => !Object.keys(cur[m.id] ?? {}).length);
        for (const m of miss) cur[m.id] = mealToPortions(m, d.rules.freeFoods);
      }
      pend(d.plan, 'plan:mode', d.plan.mode === 'equivalentes' ? 'App passa a mostrar o plano por equivalentes' : 'App volta a mostrar o plano por alimentos');
    });
    if (gen.length) toast(`Porções geradas automaticamente para: ${gen.join(', ')}. Revise antes de publicar.`);
  };

  return (
    <div className="grid" style={{ gap: 14 }}>
      <div className="card pad" style={{ background: p.plan.mode === 'equivalentes' ? 'var(--sage-50)' : 'var(--paper)' }}>
        <div className="row between wrap" style={{ gap: 12 }}>
          <div className="row" style={{ gap: 10, maxWidth: 620 }}>
            <Info size={18} color="var(--gold)" style={{ flex: 'none' }} />
            <div className="small">
              Você prescreve <b>quantas porções de cada grupo</b>; {first} escolhe o alimento dentro do grupo e o app mostra a quantidade equivalente.
              1 porção = {PORTION_GROUPS.slice(0, 4).map((g) => `${GROUP_LABEL[g].split(',')[0].toLowerCase()}: ${PORTION[g]!.hint}`).join(' · ')}…
              {p.plan.mode !== 'equivalentes' && <div className="tiny muted" style={{ marginTop: 4 }}>Você está editando um rascunho: o app segue mostrando o plano por alimentos até você ativar este modo.</div>}
            </div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-line btn-sm" onClick={generate}><RefreshCcw size={13} /> {has ? 'Recalcular' : 'Gerar'} do plano por alimentos</button>
            <button className={`btn btn-sm ${p.plan.mode === 'equivalentes' ? 'btn-line' : 'btn-ink'}`} onClick={activate}>{p.plan.mode === 'equivalentes' ? 'Voltar para “por alimentos”' : <><CheckCircle2 size={13} /> Ativar este modo</>}</button>
          </div>
        </div>
      </div>

      {v.meals.map((m) => {
        const pr = por(m.id);
        const t = portionsTotals(pr, m.items.map((i) => i.foodId));
        const unused = PORTION_GROUPS.filter((g) => pr[g] == null);
        return (
          <div className="meal" key={m.id}>
            <div className="meal-h" style={{ cursor: 'default' }}>
              <div className="meal-time num">{m.time}</div>
              <div style={{ flex: 1 }}><span className="meal-name">{m.name}</span></div>
              <div className="num small" style={{ textAlign: 'right' }}><b style={{ fontSize: 15 }}>~{fmt(t.kcal)}</b> <span className="muted">kcal</span><div className="tiny muted">C {fmt(t.cho)} · P {fmt(t.ptn)} · G {fmt(t.lip)}</div></div>
            </div>
            <div className="meal-body">
              {Object.keys(pr).length === 0 && <div className="small muted" style={{ padding: '10px 16px' }}>Sem porções. Adicione grupos abaixo ou gere a partir do plano por alimentos.</div>}
              {(Object.keys(pr) as Group[]).map((g) => (
                <div key={g} className="portion-row">
                  <span><b>{GROUP_LABEL[g]}</b><div className="tiny muted">1 porção = {PORTION[g]!.hint}</div></span>
                  <span className="qty">
                    <button onClick={() => setPor(m.id, g, (pr[g] ?? 0) - 0.5)}><Minus size={12} /></button>
                    <input value={fmt(pr[g] ?? 0, 1)} readOnly />
                    <button onClick={() => setPor(m.id, g, (pr[g] ?? 0) + 0.5)}><Plus size={12} /></button>
                  </span>
                  <span className="tiny muted">ex.: {portionExamples(g, pr[g] ?? 0, p.rules, m.items.map((i) => i.foodId), 3, m.kind).map((x) => `${x.food.name.replace(/ (cozid[oa]|grelhad[oa])$/, '')} ${x.g} g (${x.hh})`).join(' · ') || 'nenhum alimento permitido neste grupo'}</span>
                </div>
              ))}
              <div className="row wrap" style={{ padding: '10px 16px', gap: 6, borderTop: '1px solid var(--line-2)' }}>
                <span className="tiny muted">Adicionar grupo:</span>
                {unused.map((g) => <button key={g} className="chip" onClick={() => setPor(m.id, g, 1)}><Plus size={11} /> {GROUP_LABEL[g].split(',')[0]}</button>)}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
