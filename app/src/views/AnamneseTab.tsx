import { useState } from 'react';
import { ClipboardList, Send, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useStore } from '../store';
import { FOOD, FOODS } from '../data/foods';
import { fmt, TAG_LABEL, type Patient } from '../engine';
import { brDate, isoDay, type Anamnese } from '../clinic';
import { Section } from '../ui';

const blank = (): Anamnese => ({
  date: isoDay(0), objective: '', history: '', meds: '', allergies: '', intolerances: [], aversions: [], preferences: '', wake: '07:00', sleep: '23:00',
  trainTime: '', trainDays: 0, sleepH: 7, bowel: '', waterL: 1.5, alcohol: '', supplements: '', cycle: '', notes: '',
});
const INTOL = ['lactose', 'gluten', 'oleaginosa', 'peixe', 'suino', 'animal'] as const;

export default function AnamneseTab({ p }: { p: Patient }) {
  const { update, toast } = useStore();
  const [q, setQ] = useState('');
  const a = p.anamnese;
  const first = p.name.split(' ')[0];
  const set = <K extends keyof Anamnese>(k: K, v: Anamnese[K]) => update(p.id, (d) => { d.anamnese = { ...(d.anamnese ?? blank()), [k]: v }; });

  if (!a) {
    return (
      <div className="card pad" style={{ textAlign: 'center', padding: 40 }}>
        <ClipboardList size={30} color="var(--gold)" />
        <h3 style={{ fontSize: 22, marginTop: 10 }}>Anamnese ainda não preenchida</h3>
        <p className="muted" style={{ maxWidth: 520, margin: '8px auto 18px' }}>Preencha durante a consulta ou envie para {first} responder pelo app antes do atendimento. O que vier de intolerâncias e aversões vira regra do plano com um clique.</p>
        <div className="row" style={{ justifyContent: 'center', gap: 10 }}>
          <button className="btn btn-ink" onClick={() => update(p.id, (d) => { d.anamnese = blank(); })}>Preencher agora</button>
          <button className="btn btn-line" disabled={p.anamneseRequested} onClick={() => { update(p.id, (d) => { d.anamneseRequested = true; d.stage = 'aguardando'; }); toast(`Anamnese enviada para o app de ${first}.`); }}><Send size={14} /> {p.anamneseRequested ? 'Aguardando resposta do paciente' : 'Solicitar pelo app'}</button>
        </div>
        {p.anamneseRequested && (
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 16 }} onClick={() => {
            update(p.id, (d) => { d.anamnese = { ...blank(), objective: 'Emagrecimento e mais disposição', history: 'Hipotireoidismo controlado.', meds: 'Levotiroxina 50 mcg em jejum', intolerances: ['lactose'], aversions: ['brocolis'], preferences: 'Almoça fora nos dias úteis (restaurante por quilo).', wake: '06:30', sleep: '23:30', trainTime: '19:00', trainDays: 3, sleepH: 6.5, bowel: 'Intestino preso', waterL: 1.2, alcohol: 'Vinho 1x/semana', supplements: 'Nenhum', cycle: 'Regular' }; d.anamneseRequested = false; d.stage = 'pronto'; });
            toast(`${first} respondeu a anamnese. Status: pronto para atender.`);
          }}><Sparkles size={13} /> Simular resposta do paciente (demo)</button>
        )}
      </div>
    );
  }

  const ruleTags = INTOL.filter((t) => a.intolerances.includes(t) && !p.rules.forbiddenTags.includes(t));
  const ruleFoods = a.aversions.filter((f) => !p.rules.forbidden.includes(f));
  const results = q.length > 1 ? FOODS.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()) && !a.aversions.includes(f.id)).slice(0, 6) : [];
  const txt = (k: keyof Anamnese, l: string, ph = '', rows = 2) => (
    <div className="field"><label>{l}</label><textarea className="input" rows={rows} placeholder={ph} defaultValue={String(a[k] ?? '')} key={k + String(a[k])} onBlur={(e) => e.target.value !== a[k] && set(k, e.target.value as never)} /></div>
  );
  const inp = (k: keyof Anamnese, l: string, type = 'text', step?: number) => (
    <div className="field"><label>{l}</label><input className="input num" type={type} step={step} defaultValue={String(a[k] ?? '')} key={k + String(a[k])} onBlur={(e) => set(k, (type === 'number' ? Number(e.target.value) : e.target.value) as never)} /></div>
  );

  return (
    <div className="grid g-main">
      <div className="grid" style={{ alignContent: 'start' }}>
        <Section title="Objetivo e histórico" sub={`Registrada em ${brDate(a.date)} · salva automaticamente`}>
          <div className="grid" style={{ gap: 12 }}>
            {txt('objective', 'Objetivo principal (nas palavras do paciente)', 'Ex.: emagrecer 6 kg para o casamento em maio')}
            <div className="grid g2" style={{ gap: 12 }}>{txt('history', 'Histórico clínico e familiar', 'Doenças, cirurgias, histórico familiar')}{txt('meds', 'Medicamentos em uso', 'Nome, dose e horário (interações com alimentos)')}</div>
            <div className="grid g2" style={{ gap: 12 }}>{txt('allergies', 'Alergias alimentares', 'Ex.: camarão (anafilaxia)')}{txt('supplements', 'Suplementos que já usa')}</div>
          </div>
        </Section>
        <Section title="Rotina e hábitos" sub="Base para horários das refeições e para o gasto energético">
          <div className="fgrid">
            {inp('wake', 'Acorda', 'time')}{inp('sleep', 'Dorme', 'time')}{inp('sleepH', 'Horas de sono', 'number', 0.5)}
            {inp('trainTime', 'Horário do treino', 'time')}{inp('trainDays', 'Treinos por semana', 'number', 1)}{inp('waterL', 'Água hoje (L/dia)', 'number', 0.1)}
          </div>
          <div className="grid g2" style={{ gap: 12, marginTop: 12 }}>
            {txt('bowel', 'Intestino', 'Frequência, consistência (Bristol)')}{txt('alcohol', 'Álcool', 'Frequência e quantidade')}
            {txt('preferences', 'Preferências e rotina alimentar', 'Onde come, quem cozinha, o que gosta, orçamento')}{p.sex === 'F' ? txt('cycle', 'Ciclo menstrual', 'Regularidade, sintomas, contraceptivo') : txt('notes', 'Outras observações')}
          </div>
        </Section>
      </div>

      <div className="grid" style={{ alignContent: 'start' }}>
        <Section title="Restrições e aversões" sub="Viram regra do plano: somem das trocas, receitas e equivalentes">
          <div className="field"><label>Intolerâncias / exclusões</label>
            <div className="row wrap" style={{ gap: 6 }}>
              {INTOL.map((t) => <button key={t} className={`chip ${a.intolerances.includes(t) ? 'no' : ''}`} onClick={() => set('intolerances', a.intolerances.includes(t) ? a.intolerances.filter((x) => x !== t) : [...a.intolerances, t])}>{TAG_LABEL[t]}</button>)}
            </div>
          </div>
          <div className="field" style={{ marginTop: 12 }}><label>Alimentos que não come (aversões)</label>
            <div className="row wrap" style={{ gap: 6 }}>
              {a.aversions.map((f) => <span key={f} className="chip no">{FOOD[f]?.name ?? f}<button onClick={() => set('aversions', a.aversions.filter((x) => x !== f))}><X size={12} /></button></span>)}
              {a.aversions.length === 0 && <span className="tiny muted">Nenhuma registrada.</span>}
            </div>
            <input className="input" style={{ marginTop: 8 }} placeholder="Buscar alimento para adicionar" value={q} onChange={(e) => setQ(e.target.value)} />
            {results.map((f) => <button key={f.id} className="row" style={{ padding: '6px 4px', width: '100%' }} onClick={() => { set('aversions', [...a.aversions, f.id]); setQ(''); }}>+ {f.name}</button>)}
          </div>
          <div className="sep" />
          {ruleTags.length + ruleFoods.length === 0 ? (
            <div className="row small" style={{ gap: 6, color: 'var(--sage-600)' }}><ShieldCheck size={15} /> As regras do plano já refletem esta anamnese.</div>
          ) : (
            <>
              <div className="small">Ainda não estão nas regras: <b>{[...ruleTags.map((t) => TAG_LABEL[t]), ...ruleFoods.map((f) => FOOD[f]?.name ?? f)].join(', ')}</b></div>
              <button className="btn btn-ink btn-sm" style={{ marginTop: 10 }} onClick={() => {
                update(p.id, (d) => { d.rules.forbiddenTags = [...new Set([...d.rules.forbiddenTags, ...ruleTags])]; d.rules.forbidden = [...new Set([...d.rules.forbidden, ...ruleFoods])]; });
                toast('Restrições aplicadas às regras do plano.');
              }}><ShieldCheck size={13} /> Aplicar às regras do plano</button>
            </>
          )}
        </Section>
        <Section title="Leitura rápida" sub="Pontos de atenção que a anamnese levanta">
          <ul className="small" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
            {a.sleepH < 7 && <li>Sono de {fmt(a.sleepH, 1)} h: tende a aumentar fome e piorar a recuperação.</li>}
            {a.waterL < p.weightKg * 0.03 && <li>Água abaixo de 30 ml/kg ({fmt(a.waterL, 1)} L de {fmt(p.weightKg * 0.035, 1)} L sugeridos).</li>}
            {/preso|constip/i.test(a.bowel) && <li>Constipação: revisar fibras e água no plano.</li>}
            {a.meds && !/nenhum/i.test(a.meds) && <li>Medicamento em uso: {a.meds}. Verifique interações e horários.</li>}
            {a.trainTime && <li>Treina às {a.trainTime}: posicione pré e pós-treino nesse horário.</li>}
            {a.intolerances.length > 0 && <li>Exclusões: {a.intolerances.map((t) => TAG_LABEL[t]).join(', ')}.</li>}
          </ul>
        </Section>
      </div>
    </div>
  );
}
