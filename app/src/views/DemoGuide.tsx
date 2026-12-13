import { useEffect, useState } from 'react';
import { Check, ChevronDown, Compass, X } from 'lucide-react';
import { useStore, type Route } from '../store';

// Roteiro da demonstração (World Gym): cada passo diz o que mostrar e marca sozinho quando é visitado.
const KEY = 'salvia-guide';
type Step = { id: string; title: string; show: string; to: (marina?: string) => Route; done: (r: Route) => boolean };
const STEPS: Step[] = [
  { id: 'hoje', title: 'Início: quem precisa de você', show: 'O radar ordena os pacientes por risco de abandono, com o motivo e a ação.', to: () => ({ view: 'hoje' }), done: (r) => r.view === 'hoje' },
  { id: 'ficha', title: 'Ficha da Marina', show: 'Visão geral, entregas do atendimento, notas privadas e a ajuda "?" de cada seção.', to: (m) => ({ view: 'paciente', patientId: m, tab: 'geral' }), done: (r) => r.view === 'paciente' && (r.tab ?? 'geral') === 'geral' },
  { id: 'plano', title: 'Plano alimentar', show: '"Fechar a conta" bate a meta; a pílula de totais e a qualidade do cardápio (micronutrientes × DRI).', to: (m) => ({ view: 'paciente', patientId: m, tab: 'plano' }), done: (r) => r.view === 'paciente' && r.tab === 'plano' },
  { id: 'sazonal', title: 'Sazonal Chef', show: 'Receitas que cabem na refeição dentro das regras do nutri.', to: (m) => ({ view: 'paciente', patientId: m, tab: 'sazonal' }), done: (r) => r.view === 'paciente' && r.tab === 'sazonal' },
  { id: 'app', title: 'App do paciente', show: 'O que a Marina vê: plano do dia, trocas, receitas, compras e feedback.', to: (m) => ({ view: 'app', patientId: m }), done: (r) => r.view === 'app' },
  { id: 'academia', title: 'Painel da academia', show: 'Para a World Gym: alunos com nutricionista, adesão, resultado e retenção.', to: () => ({ view: 'academia' }), done: (r) => r.view === 'academia' },
];

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as { hidden?: boolean; seen?: string[] }; } catch { return {}; } };
export const showGuide = () => { localStorage.setItem(KEY, JSON.stringify({ ...read(), hidden: false })); window.dispatchEvent(new Event(KEY)); };

export default function DemoGuide() {
  const { route, go, patients } = useStore();
  const [st, setSt] = useState(read);
  const [open, setOpen] = useState(false);
  const marina = patients.find((p) => p.name.startsWith('Marina'))?.id ?? patients[0]?.id;
  const seen = st.seen ?? [];

  useEffect(() => { const on = () => setSt(read()); window.addEventListener(KEY, on); return () => window.removeEventListener(KEY, on); }, []);
  useEffect(() => {
    const hit = STEPS.find((s) => s.done(route) && !seen.includes(s.id) && (route.view !== 'paciente' || route.patientId === marina));
    if (hit) { const next = { ...st, seen: [...seen, hit.id] }; setSt(next); localStorage.setItem(KEY, JSON.stringify(next)); }
  }, [route, marina, seen, st]);

  if (st.hidden) return null;
  const n = STEPS.filter((s) => seen.includes(s.id)).length;
  const nextStep = STEPS.find((s) => !seen.includes(s.id));
  const hide = () => { const v = { ...st, hidden: true }; setSt(v); localStorage.setItem(KEY, JSON.stringify(v)); };
  const restart = () => { const v = { hidden: false, seen: [] }; setSt(v); localStorage.setItem(KEY, JSON.stringify(v)); };

  return (
    <div className={`guide ${open ? 'open' : ''}`}>
      {open ? (
        <>
          <div className="row between">
            <span className="eyebrow">Roteiro da demonstração · {n}/{STEPS.length}</span>
            <span className="row" style={{ gap: 2 }}>
              <button className="icon-btn" style={{ width: 26, height: 26 }} onClick={() => setOpen(false)} aria-label="Recolher roteiro"><ChevronDown size={14} /></button>
              <button className="icon-btn" style={{ width: 26, height: 26 }} onClick={hide} aria-label="Ocultar roteiro" title="Ocultar (volta em Conta)"><X size={14} /></button>
            </span>
          </div>
          <div className="guide-bar"><i style={{ width: `${(n / STEPS.length) * 100}%` }} /></div>
          {STEPS.map((s, i) => {
            const ok = seen.includes(s.id);
            return (
              <button key={s.id} className={`guide-step ${ok ? 'ok' : ''} ${nextStep?.id === s.id ? 'next' : ''}`} onClick={() => go(s.to(marina))}>
                <span className="guide-n">{ok ? <Check size={12} /> : i + 1}</span>
                <span><b>{s.title}</b><small>{s.show}</small></span>
              </button>
            );
          })}
          {n === STEPS.length && <button className="btn btn-ghost btn-sm" style={{ marginTop: 6 }} onClick={restart}>Recomeçar o roteiro</button>}
        </>
      ) : (
        <button className="guide-chip" onClick={() => setOpen(true)}>
          <Compass size={15} /> {nextStep ? <>Próximo: <b>{nextStep.title}</b></> : <b>Roteiro concluído</b>} <span className="guide-count">{n}/{STEPS.length}</span>
        </button>
      )}
    </div>
  );
}
