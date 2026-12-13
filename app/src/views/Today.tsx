import { AlertTriangle, ArrowRight, CalendarClock, MessageCircle, Salad, ShoppingBasket, TrendingUp, Users } from 'lucide-react';
import { useStore } from '../store';
import { radar, weeklyMenu } from '../engine';
import { APPT, expandAppts, isoDay } from '../clinic';
import { Avatar, Count, Empty, Ring, Spark } from '../ui';

export default function Today() {
  const { patients, go, lib } = useStore();
  const ranked = patients.map((p) => ({ p, r: radar(p) })).sort((a, b) => b.r.score - a.r.score);
  const withData = patients.filter((p) => p.adherence.length > 0);
  const avgAdh = withData.reduce((s, p) => s + radar(p).a7, 0) / Math.max(1, withData.length);
  const feedbacks = patients.reduce((n, p) => n + p.feedbacks.filter((f) => !f.reply).length, 0);
  const unread = patients.reduce((s, p) => s + p.unread, 0);
  const recipesWeek = patients.filter((p) => !p.plan.hidden).reduce((s, p) => s + weeklyMenu(p).flat().filter((x) => x.match).length, 0);
  const today = isoDay(0);
  const agenda = [
    ...patients.flatMap((p) => expandAppts(p.appts, today, today).filter((a) => a.type !== 'feedback').map((a) => ({ t: a.time, who: p.name, what: `${a.title}${a.online ? ' (online)' : ''}`, id: p.id, color: APPT[a.type].color }))),
    ...expandAppts(lib.events, today, today).map((a) => ({ t: a.time, who: APPT[a.type].label, what: a.title, id: '', color: APPT[a.type].color })),
  ].sort((a, b) => a.t.localeCompare(b.t));
  const consults = agenda.filter((a) => a.id).length;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <>
      {(() => {
        const n = ranked.filter((x) => x.r.level === 'alto').length;
        const now = new Date().toTimeString().slice(0, 5);
        const nx = agenda.find((a) => a.id && a.t >= now) ?? agenda.find((a) => a.id);
        return (
          <section className="greet">
            <div>
              <div className="eyebrow">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
              <h1 style={{ marginTop: 6 }}>{greet}, Aron.</h1>
              <p>{n === 1 ? '1 paciente pede' : `${n} pacientes pedem`} atenção hoje, e você tem {consults === 1 ? '1 consulta' : `${consults} consultas`} na agenda.</p>
              <div className="greet-actions">
                {nx && <button className="btn btn-primary" onClick={() => go({ view: 'paciente', patientId: nx.id })}>Próxima consulta: {nx.who.split(' ')[0]} às {nx.t} <ArrowRight size={15} /></button>}
                <button className="btn btn-line" onClick={() => go({ view: 'agenda' })}><CalendarClock size={15} /> Ver a semana</button>
              </div>
            </div>
            <img className="orb" src="/img/brand/orb.webp" alt="" />
          </section>
        );
      })()}

      <div className="grid g4" style={{ marginBottom: 18 }}>
        <div className="card kpi lift"><div className="label"><Users size={14} /> Pacientes ativos</div><div className="value num"><Count to={patients.length} /></div><div className="delta up">+2 este mês</div></div>
        <div className="card kpi lift"><div className="label"><TrendingUp size={14} /> Adesão média (7 dias)</div><div className="value num"><Count to={Math.round(avgAdh)} /><small>%</small></div><div className="delta down">−3 p.p. vs semana anterior</div></div>
        <div className="card kpi lift"><div className="label"><MessageCircle size={14} /> Feedbacks e mensagens</div><div className="value num"><Count to={feedbacks + unread} /></div><div className="delta muted">{feedbacks} feedbacks · {unread} mensagens</div></div>
        <div className="card kpi lift"><div className="label"><Salad size={14} /> Refeições via Sazonal</div><div className="value num"><Count to={recipesWeek} /></div><div className="delta up">nesta semana, dentro das suas regras</div></div>
      </div>

      <div className="grid g-main">
        <div className="card">
          <div className="card-h">
            <div><h3>Radar de atenção</h3><div className="sub">Quem precisa de você hoje, e por quê. Ordenado por risco de abandono.</div></div>
            <span className="pill gold"><AlertTriangle size={12} /> Prioridade automática</span>
          </div>
          <div style={{ marginTop: 10 }}>
            {ranked.map(({ p, r }) => (
              <div key={p.id} className="list-row click" onClick={() => go({ view: 'paciente', patientId: p.id })}>
                <Ring value={r.score} size={46} stroke={5} color={r.level === 'alto' ? 'var(--coral)' : r.level === 'medio' ? 'var(--amber)' : 'var(--sage-600)'}>{r.score}</Ring>
                <Avatar name={p.name} hue={p.hue} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row" style={{ gap: 8 }}>
                    <b>{p.name}</b>
                    <span className={`pill ${r.level === 'alto' ? 'coral' : r.level === 'medio' ? 'amber' : ''}`}>{r.level === 'alto' ? 'Atenção' : r.level === 'medio' ? 'Acompanhar' : 'No trilho'}</span>
                  </div>
                  <div className="small muted" style={{ marginTop: 2 }}>{r.reasons.length ? r.reasons.slice(0, 2).map((x) => x.text).join(' · ') : 'Adesão estável, sem pendências'}</div>
                </div>
                <div style={{ textAlign: 'right' }} className="small">
                  <Spark data={p.adherence} w={90} h={28} color={r.level === 'alto' ? 'var(--coral)' : 'var(--sage-600)'} />
                  {r.reasons[0] && <div className="tiny" style={{ color: 'var(--gold)', fontWeight: 700 }}>{r.reasons[0].action} →</div>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid" style={{ alignContent: 'start' }}>
          <div className="card">
            <div className="card-h"><h3>Agenda de hoje</h3><button className="btn btn-ghost btn-sm" onClick={() => go({ view: 'agenda' })}><CalendarClock size={15} /> Semana</button></div>
            {agenda.length === 0 && <div style={{ padding: '6px 18px 18px' }}><Empty compact title="Nada agendado para hoje" why="Um bom momento para responder feedbacks, revisar quem está em risco no radar e preparar os retornos da semana." action={<button className="btn btn-line btn-sm" onClick={() => go({ view: 'agenda' })}>Abrir a agenda</button>} /></div>}
            <div style={{ marginTop: 8 }}>
              {agenda.map((a) => (
                <div key={a.t + a.who} className={`list-row ${a.id ? 'click' : ''}`} onClick={() => a.id && go({ view: 'paciente', patientId: a.id })}>
                  <div className="num" style={{ fontWeight: 600, fontSize: 16, width: 52, color: 'var(--accent)' }}>{a.t}</div>
                  <span style={{ width: 3, alignSelf: 'stretch', borderRadius: 3, background: a.color }} />
                  <div><b>{a.who}</b><div className="small muted">{a.what}</div></div>
                </div>
              ))}
            </div>
          </div>
          <div className="hero-band">
            <div className="eyebrow" style={{ color: 'var(--sage)' }}>Diferencial Sálvia</div>
            <h2 style={{ margin: '6px 0 8px' }}>Sua prescrição chega até o prato.</h2>
            <p style={{ margin: 0, opacity: .85, maxWidth: 380, position: 'relative', zIndex: 1 }}>
              Cada plano vira receitas, cardápio da semana e lista de compras no Sazonal Chef, sempre dentro das margens que você definiu para cada paciente.
            </p>
            <button className="btn btn-gold" style={{ marginTop: 14, position: 'relative', zIndex: 1 }} onClick={() => go({ view: 'paciente', patientId: 'p1', tab: 'sazonal' })}>
              <ShoppingBasket size={15} /> Ver exemplo com Marina
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
