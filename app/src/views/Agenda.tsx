import { useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Users, Video } from 'lucide-react';
import { useStore } from '../store';
import { toTrash } from '../trash';
import { APPT, apptStatus, expandAppts, isoDay, STATUS, type Appt, type ApptStatus, type ApptType } from '../clinic';
import ApptForm from './ApptForm';

const WD = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export default function Agenda() {
  const { patients, lib, go, updateLib, update, toast } = useStore();
  const today = isoDay(0);
  const monday = addDays(today, -((new Date(`${today}T12:00:00`).getDay() + 6) % 7));
  const [week, setWeek] = useState(0);
  const [filter, setFilter] = useState<ApptType | 'todos'>('todos');
  const [stf, setStf] = useState<ApptStatus | 'todos'>('todos');
  const [form, setForm] = useState<string | null>(null);
  const [open, setOpen] = useState<(Appt & { who?: string }) | null>(null);
  const start = addDays(monday, week * 7), end = addDays(start, 6);
  const all = [
    ...patients.flatMap((p) => expandAppts(p.appts, start, end).map((a) => ({ ...a, who: p.name }))),
    ...expandAppts(lib.events, start, end).map((a) => ({ ...a, who: undefined as string | undefined })),
  ].filter((a) => filter === 'todos' || a.type === filter).sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
  const count = (t: ApptType) => all.filter((a) => a.type === t).length;
  // Status da semana: só atendimentos com paciente (consulta, retorno) e eventos contam
  const tracked = all.filter((a) => a.type !== 'compromisso' && a.type !== 'feedback');
  const stCount = (st: ApptStatus) => tracked.filter((a) => apptStatus(a, today) === st).length;
  const shown = stf === 'todos' ? all : all.filter((a) => a.type !== 'compromisso' && a.type !== 'feedback' && apptStatus(a, today) === stf);
  const setStatus = (a: Appt & { who?: string }, st: ApptStatus) => {
    const baseId = a.repeat ? a.id.replace(/-\d+$/, '') : a.id;
    const apply = (x: Appt) => { if (x.id === baseId) x.status = { ...(x.status ?? {}), [a.date]: st }; };
    if (a.patientId) update(a.patientId, (d) => { d.appts.forEach(apply); });
    else updateLib((l) => { l.events.forEach(apply); });
    setOpen({ ...a, status: { ...(a.status ?? {}), [a.date]: st } });
    toast(`${STATUS[st].label}: ${a.who ? a.who.split(' ')[0] : a.title}, ${a.date.split('-').reverse().slice(0, 2).join('/')} às ${a.time}.`);
  };

  const remove = (a: Appt & { who?: string }) => {
    const baseId = a.repeat ? a.id.replace(/-\d+$/, '') : a.id;
    if (!window.confirm(a.repeat ? 'Excluir toda a série recorrente?' : 'Excluir este agendamento?')) return;
    if (a.patientId) update(a.patientId, (d) => { const base = d.appts.find((x) => x.id === baseId); if (base) toTrash(d, 'agendamento', `${APPT[base.type].label} de ${base.date.split('-').reverse().join('/')}`, base); d.appts = d.appts.filter((x) => x.id !== baseId); });
    else updateLib((l) => { l.events = l.events.filter((x) => x.id !== baseId); });
    setOpen(null); toast('Agendamento excluído.');
  };

  return (
    <>
      <div className="top">
        <div><div className="eyebrow">Consultório</div><h1>Agenda</h1><p>Consultas, retornos, feedbacks agendados, compromissos e eventos na academia</p></div>
        <button className="btn btn-ink" onClick={() => setForm(today)}><CalendarPlus size={15} /> Novo agendamento</button>
      </div>
      <div className="row between wrap" style={{ marginBottom: 14, gap: 10 }}>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" onClick={() => setWeek(week - 1)}><ChevronLeft size={16} /></button>
          <button className="btn btn-line btn-sm" onClick={() => setWeek(0)}>Esta semana</button>
          <button className="icon-btn" onClick={() => setWeek(week + 1)}><ChevronRight size={16} /></button>
          <b style={{ marginLeft: 8 }}>{start.split('-').reverse().slice(0, 2).join('/')} – {end.split('-').reverse().join('/')}</b>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          <button className={`chip ${filter === 'todos' ? 'on' : ''}`} onClick={() => setFilter('todos')}>Todos · {all.length}</button>
          {(Object.keys(APPT) as ApptType[]).map((t) => <button key={t} className={`chip ${filter === t ? 'on' : ''}`} onClick={() => setFilter(t)}><span style={{ width: 8, height: 8, borderRadius: 99, background: APPT[t].color }} /> {APPT[t].label} · {count(t)}</button>)}
        </div>
      </div>
      <div className="week-status" role="group" aria-label="Status da semana">
        <span className="eyebrow">Status da semana</span>
        <button className={`ws ${stf === 'todos' ? 'on' : ''}`} onClick={() => setStf('todos')}><b className="num">{tracked.length}</b> Todos</button>
        {(Object.keys(STATUS) as ApptStatus[]).map((st) => (
          <button key={st} className={`ws ${stf === st ? 'on' : ''}`} onClick={() => setStf(stf === st ? 'todos' : st)}><i style={{ background: STATUS[st].color }} /><b className="num">{stCount(st)}</b> {STATUS[st].label}</button>
        ))}
        {stCount('agendado') > 0 && <span className="small muted" style={{ marginLeft: 'auto' }}>{stCount('agendado')} ainda sem confirmação</span>}
      </div>
      <div className="cal">
        {WD.map((wd, i) => {
          const d = addDays(start, i);
          const items = shown.filter((a) => a.date === d);
          return (
            <div key={d} className={`day ${d === today ? 'today' : ''}`} onDoubleClick={() => setForm(d)}>
              <div className="row between"><b className="small">{wd} <span className="muted">{d.split('-')[2]}</span></b><button className="icon-btn" style={{ width: 22, height: 22 }} title="Agendar neste dia" onClick={() => setForm(d)}>+</button></div>
              {items.map((a) => (
                <div key={a.id} className={`ev st-${apptStatus(a, today)}`} style={{ borderLeftColor: APPT[a.type].color }} onClick={() => setOpen(a)} title={STATUS[apptStatus(a, today)].label}>
                  <b className="num">{a.time}</b> {a.online && <Video size={10} />}<br />
                  <span>{a.who ? a.who.split(' ')[0] : a.title}</span>
                  <div className="tiny muted">{APPT[a.type].label}{a.who ? ` · ${a.title}` : ''}</div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {open && (
        <div className="card pad" style={{ marginTop: 16 }}>
          <div className="row between wrap">
            <div><span className="pill" style={{ background: 'var(--sage-50)' }}>{APPT[open.type].label}{open.repeat ? ` · ${open.repeat}` : ''}</span> <span className="pill line"><i className="dot" style={{ background: STATUS[apptStatus(open, today)].color }} /> {STATUS[apptStatus(open, today)].label}</span><h3 style={{ marginTop: 6 }}>{open.title}</h3>
              <div className="small muted">{open.date.split('-').reverse().join('/')} às {open.time}{open.who ? ` · ${open.who}` : ''}{open.online ? ' · online' : ''}{open.seats ? ` · ${open.seats} vagas` : ''}</div></div>
            <div className="row" style={{ gap: 8 }}>
              {open.patientId && <button className="btn btn-ink btn-sm" onClick={() => go({ view: 'paciente', patientId: open.patientId, tab: open.type === 'feedback' ? 'acompanhamento' : 'geral' })}>Abrir ficha</button>}
              {open.online && <button className="btn btn-line btn-sm" onClick={() => toast('Link da videochamada copiado (demo).')}><Video size={13} /> Entrar na chamada</button>}
              {open.type === 'evento' && <button className="btn btn-line btn-sm" onClick={() => toast('Link de inscrição copiado (demo).')}><Users size={13} /> Link de inscrição</button>}
              {open.type !== 'compromisso' && open.type !== 'feedback' && (Object.keys(STATUS) as ApptStatus[]).filter((st) => st !== apptStatus(open, today)).map((st) => (
                <button key={st} className="btn btn-line btn-sm" onClick={() => setStatus(open, st)}>{st === 'agendado' ? 'Voltar para agendado' : st === 'confirmado' ? 'Confirmar' : st === 'realizado' ? 'Marcar realizado' : 'Cancelar'}</button>
              ))}
              <button className="btn btn-ghost btn-sm" onClick={() => remove(open)}>Excluir</button>
            </div>
          </div>
        </div>
      )}
      {form && <ApptForm initialDate={form} onClose={() => setForm(null)} />}
    </>
  );
}
