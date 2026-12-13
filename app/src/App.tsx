import { useState } from 'react';
import { ArrowLeftRight, Bell, Building2, CalendarDays, Check, Download, Eye, EyeOff, FileSpreadsheet, Home, Library, MessagesSquare, Plus, RotateCcw, Smartphone, Trash2, Undo2, Users } from 'lucide-react';
import { useStore, type View } from './store';
import { Drawer, Logo } from './ui';
import { radar } from './engine';
import { daysLeft, KIND_LABEL, liveTrash, restore, RESTORED } from './trash';
import DemoGuide, { showGuide } from './views/DemoGuide';
import Today from './views/Today';
import Patients from './views/Patients';
import PatientDetail from './views/PatientDetail';
import Gym from './views/Gym';
import FoodLibrary from './views/FoodLibrary';
import PatientApp from './views/PatientApp';
import Agenda from './views/Agenda';
import Feedbacks from './views/Feedbacks';
import DataIO from './views/DataIO';

const NAV: { view: View; label: string; icon: typeof Users }[] = [
  { view: 'hoje', label: 'Início', icon: Home },
  { view: 'pacientes', label: 'Pacientes', icon: Users },
  { view: 'agenda', label: 'Agenda', icon: CalendarDays },
  { view: 'feedbacks', label: 'Feedbacks', icon: MessagesSquare },
  { view: 'biblioteca', label: 'Biblioteca', icon: Library },
  { view: 'dados', label: 'Importar e exportar', icon: ArrowLeftRight },
  { view: 'app', label: 'App do paciente', icon: Smartphone },
  { view: 'academia', label: 'Painel da academia', icon: Building2 },
];

export default function App() {
  const { route, go, patients, lib, reset, toastMsg, update, toast } = useStore();
  const [privacy, setPrivacy] = useState(false);
  const [orb, setOrb] = useState(false);
  const [acct, setAcct] = useState(false);
  const fbs = patients.reduce((n, p) => n + p.feedbacks.filter((f) => !f.reply).length, 0);
  const active = route.view === 'paciente' ? 'pacientes' : route.view;
  const ranked = patients.map((p) => ({ p, r: radar(p) })).sort((a, b) => b.r.score - a.r.score);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <div className={`shell ${privacy ? 'privacy' : ''}`}>
      <img className="deco deco-flower" src="/img/brand/flower.webp" alt="" aria-hidden />
      <img className="deco deco-petal" src="/img/brand/petal.webp" alt="" aria-hidden />

      <header className="topbar">
        <button className="brand" onClick={() => go({ view: 'hoje' })} aria-label="Sálvia, início">
          <Logo size={34} />
          <span><b>Sálvia</b><small>nutrição de precisão</small></span>
        </button>
        <nav className="topnav" aria-label="Navegação principal">
          {NAV.map((n) => (
            <button key={n.view} className={`tn ${active === n.view ? 'on' : ''}`} onClick={() => go({ view: n.view })} data-tip={n.label} aria-label={n.label}>
              <n.icon size={17} strokeWidth={1.8} />
              {active === n.view && <span>{n.label}</span>}
              {n.view === 'feedbacks' && fbs > 0 && <i className="tn-dot">{fbs}</i>}
            </button>
          ))}
        </nav>
        <div className="top-right">
          <button className="btn btn-primary" onClick={() => go({ view: 'pacientes' })}><Plus size={15} /> Novo paciente</button>
          <button className={`round ${privacy ? 'on' : ''}`} onClick={() => setPrivacy(!privacy)} data-tip={privacy ? 'Sair do modo privacidade' : 'Modo privacidade'} aria-label="Modo privacidade">{privacy ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          <button className="round" onClick={() => go({ view: 'feedbacks' })} data-tip="Notificações" aria-label="Notificações"><Bell size={16} />{fbs > 0 && <i className="round-dot" />}</button>
          <button className="round" onClick={reset} data-tip="Restaurar demo" aria-label="Restaurar demo"><RotateCcw size={15} /></button>
          <button className="account" onClick={() => setAcct(true)} aria-label="Sua conta: exportar dados e lixeira">
            <div className="avatar sm" style={{ background: 'linear-gradient(135deg, #cfe0c6, #9cb894)', color: '#21402b' }}>AG</div>
            <div><b>Aron Girardelli</b><small><Check size={11} /> CRN validado</small></div>
          </button>
        </div>
      </header>

      <main className="main">
        {route.view === 'hoje' && <Today />}
        {route.view === 'pacientes' && <Patients />}
        {route.view === 'paciente' && <PatientDetail />}
        {route.view === 'academia' && <Gym />}
        {route.view === 'biblioteca' && <FoodLibrary />}
        {route.view === 'app' && <PatientApp />}
        {route.view === 'agenda' && <Agenda />}
        {route.view === 'feedbacks' && <Feedbacks />}
        {route.view === 'dados' && <DataIO />}
      </main>

      <button className="orb-btn" onClick={() => setOrb(true)} aria-label="Abrir a assistente Sálvia"><img src="/img/brand/orb.webp" alt="" /></button>
      {orb && (
        <Drawer title="Inteligência Sálvia" sub="Leitura automática do consultório, sem IA generativa: tudo vem das regras e dos registros." onClose={() => setOrb(false)}>
          <div className="orb-hero"><img src="/img/brand/orb.webp" alt="" /><h2>{greet}, Aron.</h2></div>
          <div className="eyebrow" style={{ margin: '18px 0 8px' }}>Quem precisa de você</div>
          {ranked.filter((x) => x.r.reasons.length).slice(0, 4).map(({ p, r }) => (
            <button key={p.id} className="orb-item" onClick={() => { setOrb(false); go({ view: 'paciente', patientId: p.id }); }}>
              <b className="pv">{p.name}</b>
              <span className="small muted">{r.reasons[0].text}</span>
              <span className="tiny" style={{ color: 'var(--accent)', fontWeight: 700 }}>{r.reasons[0].action} →</span>
            </button>
          ))}
          <div className="eyebrow" style={{ margin: '18px 0 8px' }}>Atalhos</div>
          <div className="row wrap" style={{ gap: 8 }}>
            <button className="btn btn-soft btn-sm" onClick={() => { setOrb(false); go({ view: 'agenda' }); }}><CalendarDays size={14} /> Meus horários livres</button>
            <button className="btn btn-soft btn-sm" onClick={() => { setOrb(false); go({ view: 'feedbacks' }); }}><MessagesSquare size={14} /> Responder feedbacks</button>
            <button className="btn btn-soft btn-sm" onClick={() => { setOrb(false); go({ view: 'biblioteca' }); }}><Library size={14} /> Modelos de plano</button>
          </div>
        </Drawer>
      )}
      {acct && (() => {
        const trash = patients.flatMap((p) => liveTrash(p).map((t) => ({ p, t }))).sort((a, b) => b.t.at.localeCompare(a.t.at));
        const save = (name: string, body: string, type: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
        const stamp = new Date().toISOString().slice(0, 10);
        const csv = () => {
          const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
          const rows = [['Nome', 'E-mail', 'Telefone', 'Sexo', 'Idade', 'Peso (kg)', '% gordura', 'Objetivo', 'Etapa', 'Produto', 'Fim do plano', 'Tags', 'Avaliações', 'Exames', 'Feedbacks'],
            ...patients.map((p) => [p.name, p.email, p.phone, p.sex, p.age, p.weightKg, p.bodyFat, p.goal, p.stage, p.product, p.planEnd, p.tags.join('; '), p.assessments.length, p.exams.length, p.feedbacks.length])];
          save(`salvia-pacientes-${stamp}.csv`, String.fromCharCode(0xfeff) + rows.map((r) => r.map(q).join(';')).join(String.fromCharCode(10)), 'text/csv;charset=utf-8');
        };
        return (
          <Drawer title="Sua conta" sub="Tudo o que você constrói aqui é seu: leve uma cópia quando quiser e recupere o que excluiu." onClose={() => setAcct(false)}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Leve uma cópia de tudo</div>
            <p className="small muted" style={{ marginTop: 0 }}>Pacientes, planos, avaliações, exames, fotos, feedbacks, agenda e a biblioteca. O arquivo completo volta para a Sálvia; a planilha abre no Excel. Para importar do sistema antigo ou exportar em Excel e PDF, use <button className="linkish" onClick={() => { setAcct(false); go({ view: 'dados' }); }}>Importar e exportar</button>.</p>
            <div className="row wrap" style={{ gap: 8 }}>
              <button className="btn btn-ink btn-sm" onClick={() => { save(`salvia-backup-${stamp}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), app: 'Sálvia', patients, library: lib }, null, 1), 'application/json'); toast('Cópia completa baixada.'); }}><Download size={14} /> Exportar tudo (.json)</button>
              <button className="btn btn-line btn-sm" onClick={() => { csv(); toast('Planilha de pacientes baixada.'); }}><FileSpreadsheet size={14} /> Planilha de pacientes (.csv)</button>
            </div>
            <div className="eyebrow" style={{ margin: '24px 0 8px' }}>Demonstração</div>
            <button className="btn btn-line btn-sm" onClick={() => { showGuide(); setAcct(false); }}>Mostrar o roteiro da demo</button>
            <div className="eyebrow" style={{ margin: '24px 0 8px' }}>Lixeira · {trash.length}</div>
            <p className="small muted" style={{ marginTop: 0 }}>Avaliações, exames, fotos, notas, agendamentos e pedidos excluídos ficam aqui por 30 dias. Depois disso, saem de vez.</p>
            {trash.length === 0 && <div className="empty-art" style={{ padding: 16 }}><Trash2 size={26} /><span className="small">A lixeira está vazia.</span></div>}
            {trash.map(({ p, t }) => (
              <div key={t.id} className="row between small" style={{ padding: '9px 0', borderTop: '1px solid var(--line-2)', gap: 10 }}>
                <div style={{ minWidth: 0 }}><b>{KIND_LABEL[t.kind]}</b> · <span className="pv">{p.name}</span><div className="tiny muted">{t.label} · restam {daysLeft(t)} dias</div></div>
                <button className="btn btn-line btn-sm" onClick={() => { update(p.id, (d) => restore(d, t.id)); toast(`${RESTORED[t.kind]} na ficha de ${p.name.split(' ')[0]}.`); }}><Undo2 size={13} /> Restaurar</button>
              </div>
            ))}
          </Drawer>
        );
      })()}
      <DemoGuide />
      {toastMsg && <div className="toast"><Check size={16} /> {toastMsg}</div>}
    </div>
  );
}
