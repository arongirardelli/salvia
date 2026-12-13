import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarCheck, Eye, EyeOff, HelpCircle, Lock, PanelLeftClose, PanelLeftOpen, Plus, Redo2, Undo2, X, CloudCheck, Calculator, Camera, ChefHat, CircleCheck, CircleDashed, ClipboardList, Dumbbell, FlaskConical, LayoutGrid, LineChart as LineIcon, MessageCircle, MessagesSquare, Ruler, ShieldCheck, Smartphone, Utensils } from 'lucide-react';
import { useStore, usePatient } from '../store';
import { fmt, radar, uid, variantTotals, type Patient } from '../engine';
import { targetFor } from '../targets';
import { APPT, apptStatus, brDate, daysBetween, expandAppts, isoDay, STAGES, STATUS, type ApptType, type Stage } from '../clinic';
import { Avatar, Bars, Empty, LineChart, MacroBar, Ring } from '../ui';
import { APP_SWITCH, HELP, seenIn } from './sectionHelp';
import PlanEditor from './PlanEditor';
import RulesTab from './RulesTab';
import EnergyTab from './EnergyTab';
import SazonalTab from './SazonalTab';
import AnamneseTab from './AnamneseTab';
import AssessTab from './AssessTab';
import PhotosTab from './PhotosTab';
import ExamsTab from './ExamsTab';
import FollowTab, { scoreColor } from './FollowTab';
import ProgressTab from './ProgressTab';

const TABS = [
  { id: 'geral', label: 'Visão geral', icon: LayoutGrid, group: 'Atendimento' },
  { id: 'anamnese', label: 'Anamnese', icon: ClipboardList, group: 'Atendimento' },
  { id: 'avaliacoes', label: 'Avaliações', icon: Ruler, group: 'Avaliação' },
  { id: 'fotos', label: 'Fotos', icon: Camera, group: 'Avaliação' },
  { id: 'exames', label: 'Exames', icon: FlaskConical, group: 'Avaliação' },
  { id: 'energia', label: 'Energia e metas', icon: Calculator, group: 'Avaliação' },
  { id: 'plano', label: 'Plano alimentar', icon: Utensils, group: 'Plano' },
  { id: 'regras', label: 'Regras', icon: ShieldCheck, group: 'Plano' },
  { id: 'sazonal', label: 'Sazonal Chef', icon: ChefHat, group: 'Plano' },
  { id: 'acompanhamento', label: 'Acompanhamento', icon: MessagesSquare, group: 'Acompanhamento' },
  { id: 'progresso', label: 'Progresso', icon: LineIcon, group: 'Acompanhamento' },
];
const GROUPS = ['Atendimento', 'Avaliação', 'Plano', 'Acompanhamento'];
const GOAL = { perda: 'Perda de gordura', ganho: 'Hipertrofia', manutencao: 'Manutenção' };

// Entregas do atendimento (o que já foi feito para este paciente)
export function deliveries(p: Patient) {
  const today = isoDay(0);
  return [
    { k: 'Anamnese', ok: !!p.anamnese, warn: !!p.anamneseRequested, wl: 'aguardando paciente', tab: 'anamnese' },
    { k: 'Avaliação', ok: p.assessments.length > 0, warn: !!p.assessmentRequested, wl: 'aguardando paciente', tab: 'avaliacoes' },
    { k: 'Fotos', ok: p.photos.length > 0, warn: false, wl: '', tab: 'fotos' },
    { k: 'Plano publicado', ok: p.plan.version > 0 && !p.plan.hidden, warn: p.plan.pending.length > 0, wl: p.plan.version > 0 ? 'alterações não publicadas' : 'rascunho em construção', tab: 'plano' },
    { k: 'Feedback agendado', ok: expandAppts(p.appts, today, p.planEnd).some((a) => a.type === 'feedback'), warn: false, wl: '', tab: 'acompanhamento' },
  ];
}

export default function PatientDetail() {
  const { route, go, update, patients, toast, undo, redo, canUndo, canRedo, savedAt } = useStore();
  const p = usePatient(route.patientId);
  const pid = p?.id;
  // Ctrl+Z / Ctrl+Shift+Z (ou Ctrl+Y) fora de campos de texto: desfazer e refazer na ficha
  useEffect(() => {
    if (!pid) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (!(e.ctrlKey || e.metaKey) || /INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(pid); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(pid); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pid, undo, redo]);
  const [collapsed, setCollapsed] = useState<boolean | null>(null);
  const [help, setHelp] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [past, setPast] = useState<{ date: string; type: ApptType; note: string } | null>(null);
  if (!p) return <div className="empty">Paciente não encontrado.</div>;
  const tab = route.tab ?? 'geral';
  const r = radar(p);
  const left = daysBetween(isoDay(0), p.planEnd);
  const pendingFb = p.feedbacks.filter((f) => !f.reply).length;
  // Modo foco: no editor do plano a ficha recolhe em um trilho de ícones (dá para expandir).
  const focus = collapsed ?? tab === 'plano';
  const meta = TABS.find((t) => t.id === (tab === 'comparar' ? 'fotos' : tab === 'evolucao' ? 'progresso' : tab)) ?? TABS[0];
  const h = HELP[meta.id];
  const seen = seenIn(meta.id, p);
  const sw = APP_SWITCH[meta.id];
  const swOn = sw ? (sw.key === 'plan' ? !p.plan.hidden : p.appVis?.[sw.key] !== false) : false;
  const toggleApp = () => {
    if (!sw) return;
    if (sw.key === 'plan' && p.plan.version === 0) { toast('Publique o plano primeiro: até lá o paciente vê “seu nutri está preparando seu plano”.'); return; }
    update(p.id, (d) => {
      if (sw.key === 'plan') d.plan.hidden = swOn;
      else d.appVis = { ...(d.appVis ?? {}), [sw.key]: !swOn };
    });
    toast(`${sw.label}: ${swOn ? 'oculto' : 'visível'} para ${p.name.split(' ')[0]}.`);
  };

  return (
    <>
      <button className="btn btn-ghost btn-sm" style={{ marginBottom: 10 }} onClick={() => go({ view: 'pacientes' })}><ArrowLeft size={14} /> Pacientes</button>
      <div className="top patient-head" style={{ alignItems: 'center' }}>
        <div className="row" style={{ gap: 18, position: 'relative', zIndex: 1 }}>
          <Avatar name={p.name} hue={p.hue} lg />
          <div>
            <h1 style={{ fontSize: 30 }}>{p.name}</h1>
            <div className="row wrap small muted" style={{ gap: 8, marginTop: 4 }}>
              <span>{p.sex === 'F' ? 'Feminino' : 'Masculino'}, {p.age} anos · {fmt(p.heightCm)} cm · {fmt(p.weightKg, 1)} kg</span>
              <span className="pill gold">{GOAL[p.goal]}</span>
              <span className="pill line"><Dumbbell size={11} /> {p.gym}</span>
              <span className={`pill ${left <= 10 ? 'coral' : ''}`}>{p.product} · {left >= 0 ? `${left} dias restantes` : 'vencido'}</span>
              {p.tags.map((t) => <span key={t} className="pill line">{t}</span>)}
            </div>
          </div>
        </div>
        <div className="row wrap" style={{ position: 'relative', zIndex: 1 }}>
          <select className="input" style={{ width: 'auto' }} value={p.stage} onChange={(e) => update(p.id, (d) => { d.stage = e.target.value as Stage; })} title="Etapa do atendimento">
            {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <button className="btn btn-line" onClick={() => go({ view: 'app', patientId: p.id })}><Smartphone size={15} /> Ver como paciente</button>
          <button className="btn btn-ink" onClick={() => go({ view: 'app', patientId: p.id, tab: 'chat' })}><MessageCircle size={15} /> Mensagem{p.unread ? ` (${p.unread})` : ''}</button>
        </div>
      </div>

      <div className={`pd-layout ${focus ? 'focus' : ''}`}>
      <aside className="pd-nav" aria-label="Seções da ficha">
        <button className="pd-item pd-toggle" onClick={() => setCollapsed(!focus)} title={focus ? 'Expandir menu da ficha' : 'Recolher menu da ficha'} aria-label={focus ? 'Expandir menu da ficha' : 'Recolher menu da ficha'}>
          {focus ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />} <span>Recolher</span>
        </button>
        {GROUPS.map((g) => (
          <div key={g}>
            <div className="pd-group">{g}</div>
            {TABS.filter((t) => t.group === g).map((t) => {
              const on = tab === t.id || (t.id === 'fotos' && tab === 'comparar') || (t.id === 'progresso' && tab === 'evolucao');
              return (
                <button key={t.id} className={`pd-item ${on ? 'on' : ''}`} title={focus ? t.label : undefined} aria-label={t.label} onClick={() => { setHelp(false); go({ view: 'paciente', patientId: p.id, tab: t.id }); }}>
                  <t.icon size={15} /> <span>{t.label}</span>
                  {t.id === 'acompanhamento' && pendingFb > 0 && <i className="pd-badge">{pendingFb}</i>}
                  {t.id === 'anamnese' && !p.anamnese && <i className="pd-badge warn">!</i>}
                </button>
              );
            })}
          </div>
        ))}
      </aside>
      <div className="pd-body">
      <div className="sec-head">
        <div>
          <div className="eyebrow">{meta.group}</div>
          <div className="row" style={{ gap: 8 }}>
            <h2>{meta.label}</h2>
            <button className={`help-btn ${help ? 'on' : ''}`} onClick={() => setHelp(!help)} aria-expanded={help} aria-label={`Sobre a seção ${meta.label}`} title="Sobre esta seção"><HelpCircle size={16} /></button>
          </div>
        </div>
        <div className="row wrap sec-tools">
          <span className="saved" aria-live="polite" title="Tudo o que você altera é salvo na hora"><CloudCheck size={14} /> {savedAt ? `Salvo às ${new Date(savedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Salvo automaticamente'}</span>
          <span className="undo-grp">
            <button className="icon-btn" disabled={!canUndo(p.id)} onClick={() => undo(p.id)} title="Desfazer (Ctrl+Z)" aria-label="Desfazer"><Undo2 size={15} /></button>
            <button className="icon-btn" disabled={!canRedo(p.id)} onClick={() => redo(p.id)} title="Refazer (Ctrl+Shift+Z)" aria-label="Refazer"><Redo2 size={15} /></button>
          </span>
          {sw ? (
            <button className={`app-sw ${swOn ? 'on' : ''}`} role="switch" aria-checked={swOn} onClick={toggleApp} title={swOn ? 'O paciente vê no app. Clique para ocultar.' : 'Oculto no app. Clique para mostrar.'}>
              <i /> {sw.label}
            </button>
          ) : (
            <span className={`seen ${seen.tone}`} title="Quem vê esta seção">{seen.tone === 'private' ? <Lock size={12} /> : seen.tone === 'app' ? <Eye size={12} /> : <EyeOff size={12} />} {seen.label}</span>
          )}
        </div>
      </div>
      {help && h && (
        <div className="help-pop" role="note">
          <div className="row between"><span className="eyebrow">Sobre esta seção</span><button className="icon-btn" style={{ width: 26, height: 26 }} onClick={() => setHelp(false)} aria-label="Fechar ajuda"><X size={13} /></button></div>
          <p style={{ margin: '4px 0 8px', fontWeight: 600 }}>{h.what}</p>
          <ul>{h.basis.map((b) => <li key={b}>{b}</li>)}</ul>
          {h.tip && <p className="small" style={{ margin: '8px 0 0', color: 'var(--accent-2)' }}>Dica: {h.tip}</p>}
        </div>
      )}

      {tab === 'geral' && Overview()}
      {tab === 'anamnese' && <AnamneseTab p={p} />}
      {tab === 'avaliacoes' && <AssessTab p={p} onCompare={() => go({ view: 'paciente', patientId: p.id, tab: 'comparar' })} />}
      {(tab === 'fotos' || tab === 'comparar') && <PhotosTab key={tab} p={p} compare={tab === 'comparar'} />}
      {tab === 'exames' && <ExamsTab p={p} />}
      {tab === 'plano' && <PlanEditor key={p.id} p={p} />}
      {tab === 'regras' && <RulesTab p={p} />}
      {tab === 'sazonal' && <SazonalTab p={p} />}
      {tab === 'energia' && <EnergyTab p={p} />}
      {tab === 'acompanhamento' && <FollowTab p={p} />}
      {(tab === 'progresso' || tab === 'evolucao') && <ProgressTab p={p} />}
      </div>
      </div>
    </>
  );

  function Overview() {
    const tot = variantTotals(p!.plan.variants[0]);
    const tgt = targetFor(p!, p!.plan.variants[0].id);
    const w = p!.weights.length ? p!.weights : [{ d: '—', kg: p!.weightKg }];
    const fb = p!.feedbacks[0];
    const next = expandAppts(p!.appts, isoDay(0), isoDay(60))[0];
    return (
      <div className="grid g-main">
        <div className="grid">
          <div className="card pad">
            <div className="row between"><h3 style={{ fontSize: 19 }}>Objetivo</h3><span className="tiny muted">desde {p!.since}</span></div>
            <p style={{ margin: '6px 0 16px', fontSize: 15 }}>{p!.goalNote}</p>
            <div className="grid g4" style={{ gap: 10 }}>
              {[['Meta diária', `${fmt(tgt.kcal)} kcal`], ['Proteína', `${fmt(p!.target.ptnGkg, 1)} g/kg`], ['Plano atual', `${fmt(tot.kcal)} kcal`], ['Água', `${fmt(p!.plan.waterL, 1)} L`]].map(([l, v]) => (
                <div key={l} className="kv"><div className="tiny">{l}</div><b className="num">{v}</b></div>
              ))}
            </div>
            <div style={{ marginTop: 14 }}><MacroBar m={tot} /></div>
          </div>
          <div className="card pad">
            <div className="row between"><h3 style={{ fontSize: 19 }}>Adesão diária</h3><span className="small muted">refeições marcadas no app · últimos 14 dias</span></div>
            <div style={{ marginTop: 16 }}>{p!.adherence.length ? <Bars data={p!.adherence} h={110} /> : <Empty compact title="Ainda sem marcações no app" why={`A adesão aparece quando ${p!.name.split(' ')[0]} começa a marcar as refeições no app. Publique o plano para liberar.`} action={<button className="btn btn-line btn-sm" onClick={() => go({ view: 'paciente', patientId: p!.id, tab: 'plano' })}>Ir para o plano</button>} />}</div>
          </div>
          <div className="card pad">
            <div className="row between"><h3 style={{ fontSize: 19 }}>Peso</h3><b className="num">{fmt(w[w.length - 1].kg, 1)} kg <span className={(w[w.length - 1].kg - w[0].kg) * (p!.goal === 'ganho' ? 1 : -1) > 0 ? 'up' : 'muted'}>({w[w.length - 1].kg - w[0].kg > 0 ? '+' : ''}{fmt(w[w.length - 1].kg - w[0].kg, 1)})</span></b></div>
            <LineChart points={w.map((x) => ({ x: x.d, y: x.kg }))} unit="kg" h={170} />
          </div>
        </div>
        <div className="grid" style={{ alignContent: 'start' }}>
          <div className="card pad">
            <h3 style={{ fontSize: 18 }}>Entregas do atendimento</h3>
            <div style={{ marginTop: 8 }}>
              {deliveries(p!).map((d) => (
                <button key={d.k} className="row between small" style={{ width: '100%', padding: '7px 0', borderTop: '1px solid var(--line-2)' }} onClick={() => go({ view: 'paciente', patientId: p!.id, tab: d.tab })}>
                  <span className="row" style={{ gap: 8 }}>{d.ok ? <CircleCheck size={16} color="var(--sage-600)" /> : <CircleDashed size={16} color={d.warn ? 'var(--amber)' : 'var(--faint)'} />}{d.k}</span>
                  <span className="tiny muted">{d.ok ? (d.warn ? 'alterações não publicadas' : 'feito') : d.warn ? d.wl : 'pendente'} ›</span>
                </button>
              ))}
            </div>
            {next && <div className="small" style={{ marginTop: 10, padding: 10, background: 'var(--gold-soft)', borderRadius: 10 }}>Próximo: <b>{brDate(next.date)} · {next.time}</b> · {next.title}</div>}
          </div>
          <div className="card pad">
            <div className="row" style={{ gap: 14 }}>
              <Ring value={r.score} size={72} color={r.level === 'alto' ? 'var(--coral)' : r.level === 'medio' ? 'var(--amber)' : 'var(--sage-600)'}>{r.score}</Ring>
              <div><h3 style={{ fontSize: 18 }}>Risco de abandono</h3><div className="small muted">Adesão 7 dias: <b className="num">{fmt(r.a7)}%</b> · último registro há {p!.lastCheckinDays} dia(s)</div></div>
            </div>
            <div style={{ marginTop: 12 }}>
              {r.reasons.length === 0 && <div className="small muted">Tudo em dia. Bom momento para reforçar o que está funcionando.</div>}
              {r.reasons.map((x) => (
                <div key={x.text} className="row between small" style={{ padding: '8px 0', borderTop: '1px solid var(--line-2)' }}>
                  <span>{x.text}</span><button className="btn btn-line btn-sm" onClick={() => go(/feedback/i.test(x.action) ? { view: 'paciente', patientId: p!.id, tab: 'acompanhamento' } : /renova/i.test(x.action) ? { view: 'paciente', patientId: p!.id, tab: 'acompanhamento' } : /plano|gasto/i.test(x.action) ? { view: 'paciente', patientId: p!.id, tab: /gasto/i.test(x.action) ? 'energia' : 'plano' } : { view: 'app', patientId: p!.id, tab: 'chat' })}>{x.action}</button>
                </div>
              ))}
            </div>
          </div>
          <div className="card pad">
            <div className="row between"><h3 style={{ fontSize: 18 }}>Último feedback</h3>{fb && <span className={`pill ${scoreColor(fb.score)}`}>score {fb.score}</span>}</div>
            {fb ? (
              <div className="small" style={{ marginTop: 8, padding: 12, background: 'var(--cream)', borderRadius: 12 }}>
                <div className="row between tiny muted" style={{ marginBottom: 6 }}><span>{brDate(fb.date)} · adesão {fb.adherence}% · sono {fmt(fb.sleepH, 1)} h</span>{!fb.reply && <span className="pill amber">Aguardando você</span>}</div>
                “{fb.comment}”
                <div><button className="btn btn-ghost btn-sm" style={{ marginTop: 6, paddingLeft: 0 }} onClick={() => go({ view: 'paciente', patientId: p!.id, tab: 'acompanhamento' })}>{fb.reply ? 'Ver histórico' : 'Responder'} ›</button></div>
              </div>
            ) : <Empty compact title="Nenhum feedback ainda" why="O formulário semanal mede adesão, fome, energia e sono. Agende o envio recorrente até o fim do plano." action={<button className="btn btn-line btn-sm" onClick={() => go({ view: 'paciente', patientId: p!.id, tab: 'acompanhamento' })}>Agendar feedback</button>} />}
          </div>
          {NotesCard()}
          {VisitsCard()}
        </div>
      </div>
    );
  }

  function NotesCard() {
    const P = p!;
    const all = [...new Set(patients.flatMap((x) => x.tags))].filter((t) => !P.tags.includes(t)).sort();
    const addTag = (t: string) => { const v = t.trim(); if (!v || P.tags.includes(v)) return; update(P.id, (d) => { d.tags.push(v); }); setTagDraft(''); };
    return (
      <div className="card pad">
        <div className="row between"><h3 style={{ fontSize: 18 }}>Notas privadas</h3><span className="seen private"><Lock size={12} /> Só você vê</span></div>
        <textarea className="input" rows={3} style={{ marginTop: 10 }} value={P.privateNote ?? ''} placeholder="Quem indicou, família, um detalhe da vida que ajuda a lembrar da pessoa."
          onChange={(e) => update(P.id, (d) => { d.privateNote = e.target.value; })} />
        <div className="tiny faint" style={{ marginTop: 4 }}>Salva automaticamente. Não vai para o app nem para o PDF.</div>
        <div className="eyebrow" style={{ margin: '14px 0 6px' }}>Tags</div>
        <div className="row wrap" style={{ gap: 6 }}>
          {P.tags.map((t) => <span key={t} className="chip">{t}<button className="chip-x" aria-label={`Remover tag ${t}`} onClick={() => update(P.id, (d) => { d.tags = d.tags.filter((x) => x !== t); })}><X size={11} /></button></span>)}
          <input className="input tag-in" list="tag-sug" value={tagDraft} placeholder="+ tag" aria-label="Nova tag"
            onChange={(e) => setTagDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addTag(tagDraft); }} onBlur={() => addTag(tagDraft)} />
          <datalist id="tag-sug">{all.map((t) => <option key={t} value={t} />)}</datalist>
        </div>
        <div className="tiny faint" style={{ marginTop: 6 }}>As tags filtram a lista de pacientes (ex.: indicação, horário da manhã, atleta).</div>
      </div>
    );
  }

  function VisitsCard() {
    const P = p!;
    const today = isoDay(0);
    const done = expandAppts(P.appts, '2000-01-01', isoDay(-1)).filter((a) => (a.type === 'consulta' || a.type === 'retorno') && apptStatus(a, today) !== 'cancelado').reverse();
    const save = () => {
      if (!past || !past.date || past.date >= today) { toast('Escolha uma data anterior a hoje.'); return; }
      update(P.id, (d) => {
        d.appts.push({ id: `ap${uid()}`, date: past.date, time: '09:00', type: past.type, title: APPT[past.type].label, patientId: P.id, status: { [past.date]: 'realizado' }, note: past.note.trim() || undefined });
        if (past.note.trim()) d.notes.unshift({ at: past.date, text: `${APPT[past.type].label} anterior: ${past.note.trim()}` });
      });
      setPast(null); toast('Consulta anterior registrada no histórico.');
    };
    return (
      <div className="card pad">
        <div className="row between"><h3 style={{ fontSize: 18 }}>Consultas realizadas</h3><span className="tiny muted">{done.length}</span></div>
        {done.length === 0 && !past && <Empty compact title="Nenhuma consulta no histórico" why="Atendia antes em outro lugar? Lance as consultas antigas com a data original para a evolução fazer sentido." />}
        {done.slice(0, 5).map((a) => (
          <div key={a.id} className="row between small" style={{ padding: '7px 0', borderTop: '1px solid var(--line-2)' }}>
            <span className="row" style={{ gap: 8 }}><CalendarCheck size={14} color="var(--accent)" />{brDate(a.date)} · {APPT[a.type].label}</span>
            <span className="tiny muted" style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.note ?? STATUS[apptStatus(a, today)].label}</span>
          </div>
        ))}
        {past ? (
          <div className="grid" style={{ gap: 8, marginTop: 10 }}>
            <div className="row" style={{ gap: 8 }}>
              <input className="input" type="date" max={isoDay(-1)} value={past.date} onChange={(e) => setPast({ ...past, date: e.target.value })} aria-label="Data da consulta" />
              <select className="input" value={past.type} onChange={(e) => setPast({ ...past, type: e.target.value as ApptType })} aria-label="Tipo"><option value="consulta">Consulta</option><option value="retorno">Retorno</option></select>
            </div>
            <input className="input" placeholder="Resumo (opcional): o que foi feito, peso, conduta" value={past.note} onChange={(e) => setPast({ ...past, note: e.target.value })} />
            <div className="row" style={{ gap: 8 }}><button className="btn btn-ink btn-sm" onClick={save}>Registrar</button><button className="btn btn-ghost btn-sm" onClick={() => setPast(null)}>Cancelar</button></div>
          </div>
        ) : (
          <button className="btn btn-line btn-sm" style={{ marginTop: 10 }} onClick={() => setPast({ date: isoDay(-30), type: 'consulta', note: '' })}><Plus size={13} /> Registrar consulta anterior</button>
        )}
      </div>
    );
  }
}
