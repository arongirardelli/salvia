import { useState } from 'react';
import { Camera } from 'lucide-react';
import { useStore } from '../store';
import { fmt } from '../engine';
import { brDate, isoDay } from '../clinic';
import { Avatar } from '../ui';
import { scoreColor } from './FollowTab';

// Caixa de entrada de feedbacks de todos os pacientes
export default function Feedbacks() {
  const { patients, go } = useStore();
  const [f, setF] = useState<'pendentes' | 'todos'>('pendentes');
  const [win, setWin] = useState<7 | 30 | 0>(30);
  const all = patients.flatMap((p) => p.feedbacks.map((x) => ({ p, x }))).sort((a, b) => b.x.date.localeCompare(a.x.date));
  const list = f === 'pendentes' ? all.filter((a) => !a.x.reply) : all;
  // Ranking de engajamento: quem mais respondeu o feedback semanal no período
  const since = win ? isoDay(-win) : '';
  const rank = patients.map((p) => ({ p, n: p.feedbacks.filter((x) => x.date >= since).length })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n);
  const quiet = patients.filter((p) => !p.feedbacks.some((x) => x.date >= since));
  const avg = all.length ? all.reduce((s, a) => s + a.x.score, 0) / all.length : 0;
  return (
    <>
      <div className="top">
        <div><div className="eyebrow">Acompanhamento</div><h1>Feedbacks</h1><p>{all.filter((a) => !a.x.reply).length} aguardando resposta · score médio {fmt(avg)}</p></div>
        <div className="seg"><button className={f === 'pendentes' ? 'on' : ''} onClick={() => setF('pendentes')}>Aguardando resposta</button><button className={f === 'todos' ? 'on' : ''} onClick={() => setF('todos')}>Todos</button></div>
      </div>
      <div className="grid g-main">
      <div className="card">
        {list.length === 0 && <div className="empty-art"><img src="/img/brand/petal.webp" alt="" /><b>Tudo respondido.</b><span className="small">Nenhum feedback pendente por agora.</span></div>}
        {list.map(({ p, x }) => (
          <div key={x.id} className="list-row click" onClick={() => go({ view: 'paciente', patientId: p.id, tab: 'acompanhamento' })}>
            <span className={`pill scorepill ${scoreColor(x.score)}`}>{x.score}</span>
            <Avatar name={p.name} hue={p.hue} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="row" style={{ gap: 8 }}><b>{p.name}</b><span className="tiny muted">{brDate(x.date)} · {p.product}</span>{x.weightKg && <span className="tiny muted num">{fmt(x.weightKg, 1)} kg</span>}{x.photos > 0 && <span className="tiny muted"><Camera size={11} /> {x.photos}</span>}{!x.seen && <span className="pill gold">Novo</span>}</div>
              <div className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.comment || 'Sem comentário'}</div>
            </div>
            <span className="tiny" style={{ color: x.reply ? 'var(--sage-600)' : 'var(--gold)', fontWeight: 700 }}>{x.reply ? 'Respondido' : 'Responder →'}</span>
          </div>
        ))}
      </div>
      <div className="card pad" style={{ alignSelf: 'start' }}>
        <div className="row between"><h3 style={{ fontSize: 18 }}>Quem mais respondeu</h3>
          <div className="seg">{([7, 30, 0] as const).map((w) => <button key={w} className={win === w ? 'on' : ''} onClick={() => setWin(w)}>{w ? `${w} dias` : 'Tudo'}</button>)}</div></div>
        {rank.length === 0 && <div className="small muted" style={{ marginTop: 10 }}>Nenhum feedback no período.</div>}
        {rank.map(({ p, n }, i) => (
          <button key={p.id} className="row between small" style={{ width: '100%', padding: '8px 0', borderTop: i ? '1px solid var(--line-2)' : 0, marginTop: i ? 0 : 8 }} onClick={() => go({ view: 'paciente', patientId: p.id, tab: 'acompanhamento' })}>
            <span className="row" style={{ gap: 8 }}><span className="tiny muted num" style={{ width: 14 }}>{i + 1}</span><Avatar name={p.name} hue={p.hue} /><b className="pv">{p.name}</b></span>
            <span className="num">{n} {n === 1 ? 'resposta' : 'respostas'}</span>
          </button>
        ))}
        {quiet.length > 0 && (
          <div className="small" style={{ marginTop: 12, padding: 10, borderRadius: 12, background: 'var(--amber-soft)' }}>
            <b>Sem resposta no período:</b> <span className="pv">{quiet.map((p) => p.name.split(' ')[0]).join(', ')}</span>. Vale um lembrete pelo chat.
          </div>
        )}
      </div>
      </div>
    </>
  );
}
