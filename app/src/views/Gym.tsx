import { Info, TrendingUp, Users, Wallet } from 'lucide-react';
import { useStore } from '../store';
import { fmt, radar } from '../engine';
import { Avatar, Bars } from '../ui';

export default function Gym() {
  const { patients } = useStore();
  const withData = patients.filter((p) => p.adherence.length > 0); // paciente novo ainda sem adesão
  const adh = withData.reduce((s, p) => s + radar(p).a7, 0) / Math.max(1, withData.length);
  const lost = patients.filter((p) => p.goal === 'perda' && p.weights.length).reduce((s, p) => s + (p.weights[0].kg - p.weights[p.weights.length - 1].kg), 0);
  const gained = patients.filter((p) => p.goal === 'ganho' && p.weights.length).reduce((s, p) => s + (p.weights[p.weights.length - 1].kg - p.weights[0].kg), 0);
  const revenue = patients.reduce((s, p) => s + p.plan$, 0);
  const pros = [
    { name: 'Aron Girardelli', role: 'Nutricionista', pts: patients.length, adh, hue: 150 },
    { name: 'Profissional B', role: 'Nutricionista (exemplo)', pts: 18, adh: 71, hue: 30 },
    { name: 'Profissional C', role: 'Nutricionista esportiva (exemplo)', pts: 11, adh: 80, hue: 210 },
  ];

  return (
    <>
      <section className="greet">
        <div>
          <div className="eyebrow">Visão do gestor · Painel B2B</div>
          <h1 style={{ marginTop: 6 }}>World Gym · Unidade Centro</h1>
          <p>O valor que o time de nutrição gera para a academia, sem expor dados clínicos dos alunos.</p>
        </div>
        <img className="orb" src="/img/brand/flower.webp" alt="" style={{ animation: 'none', borderRadius: 0, objectFit: 'contain' }} />
      </section>

      <div className="grid g4" style={{ marginBottom: 18 }}>
        <div className="card kpi lift"><div className="label"><Users size={14} /> Alunos com nutricionista</div><div className="value num">{patients.length + 29}</div><div className="delta up">+8 no trimestre</div></div>
        <div className="card kpi lift"><div className="label"><TrendingUp size={14} /> Adesão média ao plano</div><div className="value num">{fmt(adh)}<small>%</small></div><div className="delta muted">refeições marcadas no app</div></div>
        <div className="card kpi lift"><div className="label">Resultado acumulado</div><div className="value num">−{fmt(lost, 1)}<small>kg</small></div><div className="delta up">+{fmt(gained, 1)} kg em quem busca hipertrofia</div></div>
        <div className="card kpi lift"><div className="label"><Wallet size={14} /> Receita de nutrição / mês</div><div className="value num"><small style={{ marginLeft: 0, marginRight: 3 }}>R$</small>{fmt(revenue + 29 * 285)}</div><div className="delta up">ticket adicional por aluno</div></div>
      </div>

      <div className="grid g2">
        <div className="card pad">
          <h3 style={{ fontSize: 19 }}>Retenção de alunos na academia</h3>
          <p className="small muted" style={{ marginTop: 4 }}>% de alunos ativos após N meses</p>
          <div className="grid" style={{ gap: 14, marginTop: 10 }}>
            {[['Com nutricionista', [100, 96, 93, 90, 88, 86], 'var(--sage-600)'], ['Sem nutricionista', [100, 84, 73, 64, 58, 52], 'var(--faint)']].map(([l, d, c]) => (
              <div key={l as string}>
                <div className="row between small" style={{ marginBottom: 6 }}><b>{l as string}</b><span className="num" style={{ color: c as string, fontWeight: 700 }}>{(d as number[])[5]}% no 6º mês</span></div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 60 }}>
                  {(d as number[]).map((v, i) => <div key={i} style={{ flex: 1, height: `${v}%`, background: c as string, borderRadius: 6, opacity: .25 + i * .13 }} />)}
                </div>
              </div>
            ))}
          </div>
          <div className="row tiny muted" style={{ gap: 6, marginTop: 14 }}><Info size={13} /> Números de demonstração. No piloto, viriam da catraca e do app.</div>
        </div>
        <div className="card pad">
          <h3 style={{ fontSize: 19 }}>Adesão da semana (todos os alunos)</h3>
          <div style={{ marginTop: 16 }}><Bars data={(withData[0]?.adherence ?? []).map((_, i) => Math.round(withData.reduce((s, p) => s + p.adherence[i], 0) / withData.length))} h={150} labels={['18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '1']} /></div>
        </div>
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-h"><h3>Profissionais da unidade</h3><span className="sub">CRN validado na entrada</span></div>
          <table className="t" style={{ marginTop: 8 }}>
            <thead><tr><th>Profissional</th><th className="r">Alunos</th><th className="r">Adesão média</th><th>Consultas no mês</th><th>Integração com treino</th></tr></thead>
            <tbody>
              {pros.map((x) => (
                <tr key={x.name}>
                  <td><div className="row"><Avatar name={x.name} hue={x.hue} /><div><b>{x.name}</b><div className="tiny muted">{x.role}</div></div></div></td>
                  <td className="r num strong">{x.pts}</td>
                  <td className="r num">{fmt(x.adh)}%</td>
                  <td className="num">{Math.round(x.pts * 1.6)}</td>
                  <td><span className="pill">Plano de treino conectado</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
