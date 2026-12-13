import { useState } from 'react';
import { useStore } from '../store';
import { uid } from '../engine';
import { APPT, isoDay, type Appt, type ApptType } from '../clinic';
import { Modal, Toggle } from '../ui';

// Novo agendamento: consulta, retorno, feedback (recorrente até o fim do plano), compromisso ou evento
export default function ApptForm({ patientId, onClose, initialType, initialDate }: { patientId?: string; onClose: () => void; initialType?: ApptType; initialDate?: string }) {
  const { patients, update, updateLib, toast } = useStore();
  const [type, setType] = useState<ApptType | null>(initialType ?? null);
  const [pid, setPid] = useState(patientId ?? '');
  const [a, setA] = useState({ date: initialDate ?? isoDay(1), time: '09:00', title: '', online: false, repeat: '' as '' | 'semanal' | 'quinzenal', seats: 20 });
  const p = patients.find((x) => x.id === pid);
  const needsPatient = type === 'consulta' || type === 'retorno' || type === 'feedback';

  if (!type) {
    return (
      <Modal title="Novo agendamento" sub="Escolha o que você quer agendar" onClose={onClose}>
        {(Object.keys(APPT) as ApptType[]).filter((t) => !patientId || (t !== 'compromisso' && t !== 'evento')).map((t) => (
          <button key={t} className="toggle-row" onClick={() => { setType(t); setA({ ...a, time: t === 'feedback' ? '08:00' : a.time, repeat: t === 'feedback' ? 'semanal' : '' }); }}>
            <span className="row" style={{ gap: 12 }}><span style={{ width: 10, height: 34, borderRadius: 4, background: APPT[t].color }} /><span><b>{APPT[t].label}</b><span className="tiny muted" style={{ display: 'block' }}>{APPT[t].desc}</span></span></span>
            <span className="muted">›</span>
          </button>
        ))}
      </Modal>
    );
  }
  const save = () => {
    if (needsPatient && !p) return toast('Escolha o paciente.');
    const item: Appt = {
      id: `ap${uid()}`, date: a.date, time: a.time, type, title: a.title.trim() || (type === 'feedback' ? 'Feedback de acompanhamento' : type === 'retorno' ? 'Retorno' : type === 'consulta' ? 'Consulta' : APPT[type].label),
      patientId: needsPatient ? pid : undefined, online: a.online || undefined, repeat: a.repeat || undefined, until: a.repeat && p ? p.planEnd : undefined, seats: type === 'evento' ? a.seats : undefined,
    };
    if (needsPatient) update(pid, (d) => { d.appts.push(item); });
    else updateLib((l) => { l.events.push(item); });
    toast(type === 'feedback' ? `Feedback agendado${a.repeat ? ` (${a.repeat}, até o fim do plano)` : ''}. O formulário chega no app no dia.` : `${APPT[type].label} agendado.`);
    onClose();
  };
  return (
    <Modal title={`Novo agendamento · ${APPT[type].label}`} sub={APPT[type].desc} onClose={onClose}
      foot={<><button className="btn btn-line" onClick={() => setType(null)}>Voltar</button><button className="btn btn-ink" onClick={save}>Agendar</button></>}>
      {needsPatient && !patientId && (
        <div className="field"><label>Paciente</label><select className="input" value={pid} onChange={(e) => setPid(e.target.value)}><option value="">Selecione…</option>{patients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
      )}
      <div className="field"><label>Título</label><input className="input" placeholder={type === 'evento' ? 'Ex.: Palestra sobre proteína' : 'Opcional'} value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} /></div>
      <div className="grid g2" style={{ gap: 12 }}>
        <div className="field"><label>Data</label><input className="input" type="date" value={a.date} onChange={(e) => setA({ ...a, date: e.target.value })} /></div>
        <div className="field"><label>Horário</label><input className="input" type="time" value={a.time} onChange={(e) => setA({ ...a, time: e.target.value })} /></div>
      </div>
      {type === 'feedback' && (
        <div className="field"><label>Frequência</label>
          <div className="seg">{([['', 'Uma data'], ['semanal', 'Semanal'], ['quinzenal', 'Quinzenal']] as const).map(([v, l]) => <button key={v} className={a.repeat === v ? 'on' : ''} onClick={() => setA({ ...a, repeat: v })}>{l}</button>)}</div>
          {a.repeat && p && <span className="tiny muted">Repete até o fim do plano ({p.planEnd.split('-').reverse().join('/')}).</span>}
        </div>
      )}
      {(type === 'consulta' || type === 'retorno') && <Toggle on={a.online} onChange={(v) => setA({ ...a, online: v })} label="Atendimento online" hint="Gera o link da videochamada e envia no app" />}
      {type === 'evento' && <div className="field"><label>Vagas</label><input className="input num" type="number" value={a.seats} onChange={(e) => setA({ ...a, seats: Number(e.target.value) })} /></div>}
    </Modal>
  );
}
