import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { fmt, type Macros } from './engine';

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="lg-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a4134" /><stop offset="1" stopColor="#12201a" /></linearGradient>
        <linearGradient id="lg-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c4d8bb" /><stop offset="1" stopColor="#7fa077" /></linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#lg-bg)" />
      <rect x=".5" y=".5" width="63" height="63" rx="17.5" fill="none" stroke="#d4ad6a" strokeOpacity=".45" />
      <path d="M32 11c10.5 8.4 14.6 17.6 12.4 27.8C42.8 47 37.4 52 32 52s-10.8-5-12.4-13.2C17.4 28.6 21.5 19.4 32 11z" fill="url(#lg-leaf)" />
      <path d="M32 19v31M32 30l-7-5.2M32 38.5l8-6" stroke="#1a2b21" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="47" cy="17" r="2.6" fill="#d4ad6a" />
    </svg>
  );
}

export const initials = (name: string) => name.split(' ').map((s) => s[0]).slice(0, 2).join('');
export function Avatar({ name, hue, lg }: { name: string; hue: number; lg?: boolean }) {
  return (
    <div className={`avatar ${lg ? 'lg' : ''}`} style={{ background: `hsl(${hue} 32% 90%)`, color: `hsl(${hue} 38% 28%)` }}>
      {initials(name)}
    </div>
  );
}

export function MacroBar({ m }: { m: Macros }) {
  const c = m.cho * 4, p = m.ptn * 4, l = m.lip * 9, t = c + p + l || 1;
  return (
    <div className="mbar" title={`CHO ${fmt((c / t) * 100)}% · PTN ${fmt((p / t) * 100)}% · LIP ${fmt((l / t) * 100)}%`}>
      <span style={{ width: `${(c / t) * 100}%`, background: 'var(--cho)' }} />
      <span style={{ width: `${(p / t) * 100}%`, background: 'var(--ptn)' }} />
      <span style={{ width: `${(l / t) * 100}%`, background: 'var(--lip)' }} />
    </div>
  );
}
export function MacroLegend({ m }: { m: Macros }) {
  return (
    <div className="legend num">
      <span><i style={{ background: 'var(--cho)' }} />CHO {fmt(m.cho)} g</span>
      <span><i style={{ background: 'var(--ptn)' }} />PTN {fmt(m.ptn)} g</span>
      <span><i style={{ background: 'var(--lip)' }} />LIP {fmt(m.lip)} g</span>
      <span>Fibras {fmt(m.fib)} g</span>
    </div>
  );
}

// Barra atual × meta com faixa de tolerância (regras do nutri)
export function TargetBar({ label, value, target, unit, color, margin }: { label: string; value: number; target: number; unit: string; color: string; margin: number }) {
  const max = target * 1.4;
  const pct = Math.min(100, (value / max) * 100);
  const lo = (target * (1 - margin / 100) / max) * 100;
  const hi = Math.min(100, (target * (1 + margin / 100) / max) * 100);
  const diff = ((value - target) / target) * 100;
  const ok = Math.abs(diff) <= margin;
  return (
    <div className="target">
      <div className="row between small">
        <span className="strong">{label}</span>
        <span className="num"><b>{fmt(value)}</b><span className="muted"> / {fmt(target)} {unit}</span>
          <span className={`pill ${ok ? '' : Math.abs(diff) <= margin * 2 ? 'amber' : 'coral'}`} style={{ marginLeft: 8 }}>{diff > 0 ? '+' : ''}{fmt(diff)}%</span>
        </span>
      </div>
      <div className="track">
        <div className="fill" style={{ width: `${pct}%`, background: color }} />
        <div className="band" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
      </div>
    </div>
  );
}

export function Ring({ value, size = 64, stroke = 7, color = 'var(--sage-600)', children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line-2)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value / 100))} style={{ transition: 'stroke-dashoffset .5s' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: size / 4.6 }} className="num">{children}</div>
    </div>
  );
}

export function Spark({ data, w = 120, h = 34, color = 'var(--sage-600)' }: { data: number[]; w?: number; h?: number; color?: string }) {
  if (data.length < 2) return <span className="tiny faint" style={{ display: 'inline-block', width: w }}>sem dados ainda</span>;
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  return (
    <svg width={w} height={h} style={{ overflow: 'visible' }}>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={color} opacity=".08" />
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="3" fill={color} />
    </svg>
  );
}

export function LineChart({ points, unit, h = 180, goal }: { points: { x: string; y: number }[]; unit: string; h?: number; goal?: number }) {
  const W = 560, P = 34;
  if (points.length < 2) return <div className="empty small">É preciso pelo menos 2 registros para o gráfico.</div>;
  const ys = points.map((p) => p.y).concat(goal ?? []);
  const min = Math.floor(Math.min(...ys) - 1), max = Math.ceil(Math.max(...ys) + 1);
  const X = (i: number) => P + (i / (points.length - 1)) * (W - P - 12);
  const Y = (v: number) => 12 + (1 - (v - min) / (max - min)) * (h - 40);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${X(i)},${Y(p.y)}`).join(' ');
  const ticks = [min, (min + max) / 2, max];
  return (
    <svg viewBox={`0 0 ${W} ${h}`} width="100%" style={{ display: 'block' }}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={P} x2={W - 8} y1={Y(t)} y2={Y(t)} stroke="var(--line-2)" />
          <text x={P - 8} y={Y(t) + 4} textAnchor="end" fontSize="10.5" fill="var(--faint)">{fmt(t, t % 1 ? 1 : 0)}</text>
        </g>
      ))}
      {goal != null && <g><line x1={P} x2={W - 8} y1={Y(goal)} y2={Y(goal)} stroke="var(--gold)" strokeDasharray="4 4" /><text x={W - 10} y={Y(goal) - 6} textAnchor="end" fontSize="10.5" fill="var(--gold)">meta {fmt(goal, 1)} {unit}</text></g>}
      <path d={`${d} L${X(points.length - 1)},${h - 28} L${X(0)},${h - 28} Z`} fill="var(--sage-600)" opacity=".07" />
      <path d={d} fill="none" stroke="var(--ink)" strokeWidth="2" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={X(i)} cy={Y(p.y)} r="3.6" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.8" />
          <text x={X(i)} y={h - 10} textAnchor="middle" fontSize="10.5" fill="var(--faint)">{p.x}</text>
        </g>
      ))}
    </svg>
  );
}

export function Bars({ data, h = 70, labels }: { data: number[]; h?: number; labels?: string[] }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: h }}>
      {data.map((v, i) => (
        <div key={i} style={{ flex: 1, display: 'grid', gap: 4, justifyItems: 'center' }} title={`${v}%`}>
          <div style={{ width: '100%', height: (v / 100) * (h - (labels ? 16 : 0)), borderRadius: 5, background: v >= 75 ? 'var(--sage-600)' : v >= 55 ? 'var(--amber)' : 'var(--coral)', opacity: .85 }} />
          {labels && <span className="tiny faint">{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
}

export function Drawer({ title, sub, onClose, children }: { title: ReactNode; sub?: ReactNode; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog">
        <div className="drawer-h row between">
          <div><h3 style={{ fontSize: 21 }}>{title}</h3>{sub && <div className="muted small" style={{ marginTop: 2 }}>{sub}</div>}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="drawer-b">{children}</div>
      </aside>
    </>
  );
}

export function Modal({ title, sub, onClose, children, foot, wide }: { title: ReactNode; sub?: ReactNode; onClose: () => void; children: ReactNode; foot?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog">
        <div className="drawer-h row between">
          <div><h3 style={{ fontSize: 20 }}>{title}</h3>{sub && <div className="muted small" style={{ marginTop: 2 }}>{sub}</div>}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="modal-b">{children}</div>
        {foot && <div className="modal-f">{foot}</div>}
      </div>
    </>
  );
}

export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode }) {
  return (
    <button type="button" className="toggle-row" onClick={() => onChange(!on)}>
      <span><b className="small">{label}</b>{hint && <span className="tiny muted" style={{ display: 'block' }}>{hint}</span>}</span>
      <span className={`switch ${on ? 'on' : ''}`}><i /></span>
    </button>
  );
}

export function Section({ title, sub, right, children }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="card pad">
      <div className="row between wrap" style={{ marginBottom: 12 }}>
        <div><h3 style={{ fontSize: 18 }}>{title}</h3>{sub && <div className="small muted">{sub}</div>}</div>
        {right}
      </div>
      {children}
    </div>
  );
}

// Número que conta até o valor ao aparecer (respeita "reduzir movimento").
export function Count({ to, dec = 0 }: { to: number; dec?: number }) {
  const [v, setV] = useState(() => (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? to : 0));
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setV(to); return; }
    let raf = 0; const t0 = performance.now(); const dur = 900;
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / dur); setV(to * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })}</>;
}

// Estado vazio que ensina: o que é, por que importa e qual é o próximo passo.
export function Empty({ icon, eyebrow, title, why, action, compact }: { icon?: ReactNode; eyebrow?: string; title: ReactNode; why: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={`teach ${compact ? 'compact' : ''}`}>
      {icon && <div className="teach-ic">{icon}</div>}
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <b className="teach-t">{title}</b>
        <p className="small muted">{why}</p>
        {action && <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>{action}</div>}
      </div>
    </div>
  );
}
