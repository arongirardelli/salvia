import { useState } from 'react';
import { CalendarPlus, Camera, MessageCircle, RefreshCw, StickyNote, Trash2, Video } from 'lucide-react';
import { useStore } from '../store';
import { toTrash } from '../trash';
import { fmt, type Patient } from '../engine';
import { APPT, brDate, daysBetween, expandAppts, isoDay, type Feedback } from '../clinic';
import { Drawer, Empty, Section } from '../ui';
import ApptForm from './ApptForm';

export const scoreColor = (s: number) => (s >= 80 ? '' : s >= 65 ? 'amber' : 'coral');

export default function FollowTab({ p }: { p: Patient }) {
  const { update, toast, go } = useStore();
  const [open, setOpen] = useState<Feedback | null>(null);
  const [reply, setReply] = useState('');
  const [newAppt, setNewAppt] = useState(false);
  const [note, setNote] = useState('');
  const first = p.name.split(' ')[0];
  const upcoming = expandAppts(p.appts, isoDay(0), isoDay(60)).slice(0, 8);
  const left = daysBetween(isoDay(0), p.planEnd);

  const send = (f: Feedback) => {
    if (!reply.trim()) return;
    update(p.id, (d) => {
      const x = d.feedbacks.find((y) => y.id === f.id)!; x.reply = reply.trim(); x.seen = true;
      d.feedbackPending = d.feedbacks.some((y) => !y.reply && !y.seen);
      d.chat.push({ from: 'nutri', text: `Sobre seu feedback de ${brDate(f.date)}: ${reply.trim()}`, at: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) });
    });
    setReply(''); setOpen(null); toast(`Resposta enviada para o app de ${first}.`);
  };

  return (
    <div className="grid g-main">
      <div className="grid" style={{ alignContent: 'start' }}>
        <Section title="Feedbacks" sub="Formulário semanal respondido no app. O score combina adesão, fome, energia e sono.">
          {p.feedbacks.length === 0 && <Empty compact title="Nenhum feedback recebido ainda" why="O formulário semanal chega pelo app e mede adesão, fome, energia e sono. Agende o envio recorrente ao lado: ele vai até o fim do plano." />}
          {p.feedbacks.map((f) => (
            <div key={f.id} className="list-row click" style={{ padding: '12px 4px' }} onClick={() => { setOpen(f); setReply(''); if (!f.seen) update(p.id, (d) => { d.feedbacks.find((y) => y.id === f.id)!.seen = true; }); }}>
              <span className={`pill scorepill ${scoreColor(f.score)}`}>{f.score}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row" style={{ gap: 8 }}><b className="small">{brDate(f.date)}</b>{f.weightKg && <span className="tiny muted num">{fmt(f.weightKg, 1)} kg</span>}{f.photos > 0 && <span className="tiny muted"><Camera size={11} /> {f.photos} fotos</span>}{!f.reply && <span className="pill amber">Aguardando resposta</span>}{!f.seen && <span className="pill gold">Novo</span>}</div>
                <div className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.comment || 'Sem comentário'}</div>
              </div>
            </div>
          ))}
        </Section>
        <Section title="Notas privadas" sub="Só você vê. Use para raciocínio clínico e combinados.">
          <div className="row" style={{ gap: 8 }}>
            <input className="input" placeholder="Nova nota…" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && note.trim()) { update(p.id, (d) => { d.notes.unshift({ at: isoDay(0), text: note.trim() }); }); setNote(''); } }} />
            <button className="btn btn-ink" onClick={() => { if (note.trim()) { update(p.id, (d) => { d.notes.unshift({ at: isoDay(0), text: note.trim() }); }); setNote(''); } }}><StickyNote size={14} /></button>
          </div>
          {p.notes.map((n, i) => (
            <div key={i} className="row between small" style={{ padding: '9px 0', borderTop: '1px solid var(--line-2)', alignItems: 'flex-start' }}>
              <span><span className="tiny muted">{brDate(n.at)}</span><br />{n.text}</span>
              <button className="icon-btn" onClick={() => { update(p.id, (d) => { toTrash(d, 'nota', `Nota: ${n.text.slice(0, 40)}`, n); d.notes.splice(i, 1); }); toast('Nota movida para a lixeira (30 dias).'); }}><Trash2 size={13} /></button>
            </div>
          ))}
        </Section>
      </div>

      <div className="grid" style={{ alignContent: 'start' }}>
        <Section title="Plano contratado" sub={`${p.product} · desde ${p.since}`}>
          <div className="row between">
            <div><div className="tiny muted">Vence em</div><b className="num">{brDate(p.planEnd)}</b></div>
            <span className={`pill ${left <= 10 ? 'coral' : left <= 20 ? 'amber' : ''}`}>{left >= 0 ? `${left} dias restantes` : `vencido há ${-left} dias`}</span>
          </div>
          <div className="row" style={{ gap: 8, marginTop: 12 }}>
            {[30, 90].map((n) => <button key={n} className="btn btn-line btn-sm" onClick={() => { update(p.id, (d) => { const base = d.planEnd > isoDay(0) ? d.planEnd : isoDay(0); const x = new Date(`${base}T12:00:00`); x.setDate(x.getDate() + n); d.planEnd = x.toISOString().slice(0, 10); }); toast(`Plano renovado por mais ${n} dias.`); }}><RefreshCw size={12} /> Renovar +{n} dias</button>)}
          </div>
        </Section>
        <Section title="Agendamentos" sub="Próximos 60 dias" right={<button className="btn btn-ink btn-sm" onClick={() => setNewAppt(true)}><CalendarPlus size={13} /> Novo</button>}>
          {upcoming.length === 0 && <div className="small muted">Nada agendado. Agende o retorno e o feedback semanal.</div>}
          {upcoming.map((a) => (
            <div key={a.id} className="row small" style={{ padding: '8px 0', borderTop: '1px solid var(--line-2)', gap: 10 }}>
              <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, background: APPT[a.type].color }} />
              <div style={{ flex: 1 }}><b>{brDate(a.date)} · {a.time}</b> <span className="muted">{APPT[a.type].label}{a.repeat ? ` (${a.repeat})` : ''}</span><div className="tiny muted">{a.title}</div></div>
              {a.online && <span className="pill line"><Video size={11} /> online</span>}
            </div>
          ))}
        </Section>
      </div>

      {open && (
        <Drawer title={`Feedback de ${brDate(open.date)}`} sub={<>Score <b>{open.score}</b> · {first}</>} onClose={() => setOpen(null)}>
          <div className="grid g2" style={{ gap: 10 }}>
            {[['Adesão ao plano', `${open.adherence}%`], ['Fome', ['', 'Pouca', 'Leve', 'Moderada', 'Forte', 'Muito forte'][open.hunger]], ['Energia', `${open.energy}/5`], ['Sono', `${fmt(open.sleepH, 1)} h`], ['Intestino', open.bowel], ['Peso informado', open.weightKg ? `${fmt(open.weightKg, 1)} kg` : '—']].map(([l, v]) => (
              <div key={l} className="kv"><span className="tiny">{l}</span><b>{v}</b></div>
            ))}
          </div>
          <div className="small" style={{ marginTop: 14, padding: 12, background: 'var(--cream)', borderRadius: 12 }}>“{open.comment || 'Sem comentário'}”</div>
          {open.photos > 0 && <button className="btn btn-line btn-sm" style={{ marginTop: 10 }} onClick={() => { setOpen(null); go({ view: 'paciente', patientId: p.id, tab: 'fotos' }); }}><Camera size={13} /> Ver as {open.photos} fotos enviadas</button>}
          <div className="sep" />
          {open.reply ? <div className="small"><b>Sua resposta:</b> {open.reply}</div> : (
            <>
              <div className="field"><label>Responder (vai para o chat do app)</label><textarea className="input" rows={4} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Ex.: Boa, ${first}! Liberei uma opção doce no lanche da tarde…`} /></div>
              <div className="row" style={{ gap: 8, marginTop: 10 }}>
                <button className="btn btn-ink" onClick={() => send(open)}><MessageCircle size={14} /> Enviar resposta</button>
                <button className="btn btn-line" onClick={() => { setOpen(null); go({ view: 'paciente', patientId: p.id, tab: 'plano' }); }}>Ajustar o plano</button>
              </div>
            </>
          )}
        </Drawer>
      )}
      {newAppt && <ApptForm patientId={p.id} onClose={() => setNewAppt(false)} />}
    </div>
  );
}
