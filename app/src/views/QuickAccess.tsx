import { useState } from 'react';
import { ArrowRight, Calculator, ClipboardList, FlaskConical, ShieldCheck } from 'lucide-react';
import { useStore } from '../store';
import { energy, fmt, TAG_LABEL, type Macros, type Patient } from '../engine';
import { FOOD } from '../data/foods';
import { brDate, EXAM, examFlag, homa } from '../clinic';
import { Empty } from '../ui';

// Acesso rápido no editor: consultar energia, anamnese, exames e regras sem sair do plano.
const PANES = [
  { id: 'energia', label: 'Energia', icon: Calculator },
  { id: 'anamnese', label: 'Anamnese', icon: ClipboardList },
  { id: 'exames', label: 'Exames', icon: FlaskConical },
  { id: 'regras', label: 'Regras', icon: ShieldCheck },
] as const;
type Pane = (typeof PANES)[number]['id'];

export default function QuickAccess({ p, tgt }: { p: Patient; tgt: Macros }) {
  const { go } = useStore();
  const [pane, setPane] = useState<Pane>('energia');
  const open = (tab: string) => go({ view: 'paciente', patientId: p.id, tab });
  const Row = ({ k, v, warn }: { k: string; v: string; warn?: boolean }) => (
    <div className="qa-row"><span>{k}</span><b className={warn ? 'warn' : ''}>{v}</b></div>
  );

  return (
    <div className="card pad qa">
      <div className="row between"><h3 style={{ fontSize: 18 }}>Acesso rápido</h3><span className="tiny muted">sem sair do plano</span></div>
      <div className="qa-tabs" role="tablist">
        {PANES.map((x) => (
          <button key={x.id} role="tab" aria-selected={pane === x.id} className={pane === x.id ? 'on' : ''} onClick={() => setPane(x.id)} title={x.label}>
            <x.icon size={15} /><span>{x.label}</span>
          </button>
        ))}
      </div>
      <div className="qa-body">
        {pane === 'energia' && (() => {
          const e = energy(p).eq[0];
          return (<>
            <Row k="Meta desta variação" v={`${fmt(tgt.kcal)} kcal`} />
            <Row k={`TMB (${e.name})`} v={`${fmt(e.tmb)} kcal`} />
            <Row k={`Gasto total (fator ${fmt(p.activity, 2)})`} v={`${fmt(e.get)} kcal`} />
            <Row k="Atividades cadastradas" v={p.activities.length ? `${p.activities.length}` : 'nenhuma'} />
            <Row k="Proteína / gordura prescritas" v={`${fmt(p.target.ptnGkg, 1)} / ${fmt(p.target.lipGkg, 1)} g/kg`} />
            <Row k="Peso · % gordura" v={`${fmt(p.weightKg, 1)} kg · ${fmt(p.bodyFat, 1)}%`} />
          </>);
        })()}
        {pane === 'anamnese' && (p.anamnese ? (<>
          <Row k="Intolerâncias" v={p.anamnese.intolerances.map((t) => TAG_LABEL[t] ?? t).join(', ') || 'nenhuma'} warn={p.anamnese.intolerances.length > 0} />
          <Row k="Aversões" v={p.anamnese.aversions.map((f) => FOOD[f]?.name ?? f).join(', ') || 'nenhuma'} warn={p.anamnese.aversions.length > 0} />
          <Row k="Acorda · dorme" v={`${p.anamnese.wake} · ${p.anamnese.sleep} (${fmt(p.anamnese.sleepH, 1)} h)`} />
          <Row k="Treino" v={p.anamnese.trainDays ? `${p.anamnese.trainTime}, ${p.anamnese.trainDays}x/semana` : 'não treina'} />
          {p.anamnese.meds && <Row k="Medicamentos" v={p.anamnese.meds} />}
          {p.anamnese.preferences && <div className="small muted" style={{ marginTop: 6 }}>“{p.anamnese.preferences}”</div>}
        </>) : <Empty compact title="Anamnese não preenchida" why="Intolerâncias, aversões e horários ajudam a montar refeições que a pessoa consegue seguir." />)}
        {pane === 'exames' && (() => {
          const last = [...p.exams].sort((a, b) => b.date.localeCompare(a.date))[0];
          if (!last) return <Empty compact title="Nenhum exame registrado" why="Com o último laudo, os valores fora da referência aparecem aqui enquanto você monta o plano." />;
          const out = Object.entries(last.values).filter(([id, v]) => EXAM[id] && examFlag(id, v, p.sex) !== 'ok');
          const h = homa(last);
          return (<>
            <div className="tiny muted" style={{ marginBottom: 6 }}>Coleta de {brDate(last.date)}{last.lab ? ` · ${last.lab}` : ''}</div>
            {out.length === 0 && !(h != null && h >= 2.7) && <div className="small" style={{ color: 'var(--accent-2)' }}>Tudo dentro da referência.</div>}
            {out.map(([id, v]) => <Row key={id} k={EXAM[id].name} v={`${fmt(v, 1)} ${EXAM[id].unit} · ${examFlag(id, v, p.sex)}`} warn />)}
            {h != null && h >= 2.7 && <Row k="HOMA-IR" v={`${fmt(h, 2)} · alto`} warn />}
          </>);
        })()}
        {pane === 'regras' && (<>
          <Row k="Margem do dia · dos macros" v={`±${p.rules.kcalMargin}% · ±${p.rules.macroMargin}%`} />
          <Row k="Restrições" v={p.rules.forbiddenTags.map((t) => TAG_LABEL[t] ?? t).join(', ') || 'nenhuma'} warn={p.rules.forbiddenTags.length > 0} />
          <Row k="Alimentos proibidos" v={p.rules.forbidden.map((f) => FOOD[f]?.name ?? f).join(', ') || 'nenhum'} warn={p.rules.forbidden.length > 0} />
          <Row k="Livres" v={p.rules.freeFoods.map((f) => FOOD[f]?.name ?? f).join(', ') || 'nenhum'} />
        </>)}
      </div>
      <button className="btn btn-ghost btn-sm" style={{ paddingLeft: 0, marginTop: 4 }} onClick={() => open(pane === 'energia' ? 'energia' : pane === 'anamnese' ? 'anamnese' : pane === 'exames' ? 'exames' : 'regras')}>
        Abrir {PANES.find((x) => x.id === pane)!.label.toLowerCase()} completa <ArrowRight size={13} />
      </button>
    </div>
  );
}
