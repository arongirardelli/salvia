import { useMemo, useState } from 'react';
import { ArrowLeftRight, Bell, Camera, Check, ChefHat, ClipboardList, Droplets, Home, LineChart as LineIcon, MessageCircle, Send, ShoppingBasket } from 'lucide-react';
import { useStore, usePatient } from '../store';
import { FOOD, GROUP_LABEL, type Group } from '../data/foods';
import { describeItem, feedbackScore, isoDay, PORTION, portionExamples, POSES, shortDate, silhouette } from '../clinic';
import { buyQty, equivalents, fmt, household, matchRecipes, shoppingList, sumItems, uid, variantForDay, visible, weeklyMenu, type Match } from '../engine';
import { Avatar, LineChart, Ring } from '../ui';
import { RecipeDrawer } from './SazonalTab';

type T = 'hoje' | 'receitas' | 'compras' | 'evolucao' | 'chat';

export default function PatientApp() {
  const { route, go, patients, update, toast } = useStore();
  const p = usePatient(route.patientId) ?? patients[0];
  const [tab, setTab] = useState<T>((route.tab as T) ?? 'hoje');
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<Match | null>(null);
  const [msg, setMsg] = useState('');
  const [bought, setBought] = useState<Record<string, boolean>>({});
  const [kg, setKg] = useState('');
  const [fb, setFb] = useState<{ hunger: number; energy: number; sleepH: number; adherence: number; bowel: string; comment: string } | null>(null);
  const day = (new Date().getDay() + 6) % 7;
  const v = variantForDay(p.plan, day);
  const done = v.meals.filter((m) => p.checks[m.id]).length;
  const consumed = v.meals.filter((m) => p.checks[m.id]).reduce((s, m) => s + sumItems(m.items).kcal, 0);
  const total = v.meals.reduce((s, m) => s + sumItems(m.items).kcal, 0);
  const menu = useMemo(() => weeklyMenu(p), [p]);
  const shop = useMemo(() => shoppingList(menu), [menu]);
  const first = p.name.split(' ')[0];
  const lastChange = p.plan.history[0];
  const hidden = p.plan.hidden || (p.plan.showFrom != null && p.plan.showFrom > isoDay(0)) || p.plan.version === 0;
  const eqMode = p.plan.mode === 'equivalentes';
  const waterToday = p.water7[p.water7.length - 1] ?? 0;
  const addWater = (l: number) => update(p.id, (d) => { if (!d.water7.length) d.water7.push(0); d.water7[d.water7.length - 1] = Math.round((d.water7[d.water7.length - 1] + l) * 100) / 100; });

  const send = () => {
    if (!msg.trim()) return;
    update(p.id, (d) => { d.chat.push({ from: 'nutri', text: msg.trim(), at: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) }); d.unread = 0; });
    setMsg('');
  };

  return (
    <>
      <div className="top">
        <div>
          <div className="eyebrow">Experiência do paciente</div>
          <h1>App do paciente</h1>
          <p>O que {first} vê no celular. O que você muda no consultório aparece aqui depois de publicado.</p>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          {patients.map((x) => (
            <button key={x.id} className={`chip ${x.id === p.id ? 'on' : ''}`} onClick={() => go({ view: 'app', patientId: x.id })}>{x.name.split(' ')[0]}</button>
          ))}
        </div>
      </div>

      <div className="phone-stage">
        <div className="phone">
          <div className="screen">
            <div className="notch" />
            <div className="app-scroll">
              {tab === 'hoje' && hidden && (
                <>
                  <div className="app-hero"><img src="/img/brand/flower.webp" alt="" /><div><h2>Olá, {first}</h2></div></div>
                  {p.anamneseRequested && (
                    <div className="app-meal" style={{ background: 'var(--gold-soft)' }}>
                      <div className="row" style={{ gap: 8 }}><ClipboardList size={16} color="var(--gold)" /><b className="small">Responda sua anamnese</b></div>
                      <div className="tiny muted" style={{ margin: '4px 0 8px' }}>Leva 5 minutos e deixa sua primeira consulta muito mais produtiva.</div>
                      <button className="btn btn-ink btn-sm" onClick={() => go({ view: 'paciente', patientId: p.id, tab: 'anamnese' })}>Responder agora</button>
                    </div>
                  )}
                  <div className="app-meal" style={{ textAlign: 'center', padding: 26 }}>
                    <img src="/img/brand/orb.webp" alt="" style={{ width: 84, height: 84, borderRadius: '50%', mixBlendMode: 'multiply', marginBottom: 8 }} />
                    <b>Seu nutri está preparando seu plano</b>
                    <div className="small muted" style={{ marginTop: 6 }}>{p.plan.showFrom && p.plan.showFrom > isoDay(0) ? `Ele fica disponível em ${p.plan.showFrom.split('-').reverse().join('/')}.` : 'Você recebe uma notificação assim que ele for publicado.'}</div>
                  </div>
                </>
              )}
              {tab === 'hoje' && !hidden && (
                <>
                  <div className="app-hero">
                    <img src="/img/brand/flower.webp" alt="" />
                    <div className="row between" style={{ width: '100%' }}>
                      <div><div className="tiny" style={{ opacity: .8 }}>{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' })}</div><h2>Olá, {first}</h2></div>
                      <Avatar name={p.name} hue={p.hue} />
                    </div>
                  </div>
                  <div className="row" style={{ gap: 6, marginBottom: 12, background: 'var(--gold-soft)', padding: '9px 12px', borderRadius: 14, fontSize: 12 }}>
                    <Bell size={14} color="var(--gold)" /><span><b>Plano atualizado</b> · {lastChange.text.replace(/^v\d+ · /, '')}</span>
                  </div>
                  <div className="card" style={{ padding: 16, marginBottom: 14, display: 'flex', gap: 14, alignItems: 'center' }}>
                    <Ring value={(done / v.meals.length) * 100} size={70}>{done}/{v.meals.length}</Ring>
                    <div>
                      <div className="pill ink" style={{ marginBottom: 6 }}>{v.name}</div>
                      <div className="small"><b className="num">{fmt(consumed)}</b> <span className="muted">de {fmt(total)} kcal</span></div>
                      <div className="tiny muted">Água: {fmt(p.plan.waterL, 1)} L · marque cada refeição feita</div>
                    </div>
                  </div>
                  {visible(p, 'orientacoes') && [['Instruções gerais', p.plan.notes], ['Ingestão hídrica', `${fmt(p.plan.waterL, 1)} L por dia. Hoje: ${fmt(waterToday, 1)} L`], ['Refeição livre', p.plan.freeMeal], ['Suplementos', p.plan.supplements], ['Informações adicionais', p.plan.footer]].filter(([, t]) => t).map(([l, t]) => (
                    <details key={l} className="accordion"><summary>{l} <span className="muted">⌄</span></summary><div>{t}</div></details>
                  ))}
                  <div className="row between app-meal" style={{ padding: '10px 14px' }}>
                    <span className="row small" style={{ gap: 6 }}><Droplets size={15} color="var(--ptn)" /> Água hoje <b className="num">{fmt(waterToday, 2)} / {fmt(p.plan.waterL, 1)} L</b></span>
                    <span className="row" style={{ gap: 4 }}><button className="btn btn-line btn-sm" onClick={() => addWater(0.25)}>+250 ml</button><button className="btn btn-line btn-sm" onClick={() => addWater(0.5)}>+500</button></span>
                  </div>
                  <div className="tiny strong muted" style={{ margin: '12px 0 6px', textTransform: 'uppercase', letterSpacing: '.08em' }}>Minhas refeições</div>
                  {v.meals.map((m) => {
                    const on = !!p.checks[m.id];
                    const t = sumItems(m.items);
                    return (
                      <div key={m.id} className="app-meal" style={{ opacity: on ? 0.7 : 1 }}>
                        <div className="row between">
                          <div><div className="tiny" style={{ color: 'var(--gold)', fontWeight: 700 }}>{m.time}</div><b>{m.name}</b> <span className="tiny muted num">· {fmt(t.kcal)} kcal</span></div>
                          <button className={`check ${on ? 'on' : ''}`} onClick={() => update(p.id, (d) => { d.checks[m.id] = !on; if (!on) d.lastCheckinDays = 0; })}>{on && <Check size={14} />}</button>
                        </div>
                        {eqMode && Object.keys(p.plan.portions[v.id]?.[m.id] ?? {}).length > 0 ? (
                          <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
                            {(Object.entries(p.plan.portions[v.id]?.[m.id] ?? {}) as [Group, number][]).map(([g, n]) => (
                              <div key={g} className="small"><b>{fmt(n, 1)} {n > 1 ? 'porções' : 'porção'} de {GROUP_LABEL[g].split(',')[0].toLowerCase()}</b>
                                <div className="tiny muted">escolha 1: {portionExamples(g, n, p.rules, m.items.map((i) => i.foodId), 3, m.kind).map((x) => `${x.food.name.replace(/ (cozid[oa]|grelhad[oa])$/, '')} ${x.hh}`).join(' · ')}</div></div>
                            ))}
                            <div className="tiny faint">1 porção de cereais = {PORTION.cereais!.hint}</div>
                          </div>
                        ) : (
                          <div style={{ marginTop: 8, display: 'grid', gap: 4 }}>
                            {m.items.map((it, i) => (
                              <div key={it.foodId + i} className="row between small" style={{ alignItems: 'flex-start' }}>
                                <span>{describeItem(it)}{p.rules.freeFoods.includes(it.foodId) && <span className="free-tag">À VONTADE</span>}</span>
                                <span className="muted tiny" style={{ whiteSpace: 'nowrap', marginLeft: 8 }}>{household(it)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {m.note && <div className="tiny" style={{ marginTop: 6, color: 'var(--muted)' }}>📝 {m.note}</div>}
                        {swapFor === m.id ? (
                          <div style={{ marginTop: 10, background: 'var(--sage-50)', borderRadius: 12, padding: 10 }}>
                            <div className="tiny strong" style={{ marginBottom: 6 }}>Trocas liberadas pelo seu nutri</div>
                            {m.items.filter((it) => p.rules.swapGroups.includes(FOOD[it.foodId].group) && !p.rules.freeFoods.includes(it.foodId)).slice(0, 3).map((it) => (
                              <div key={it.foodId} className="tiny" style={{ marginBottom: 6 }}>
                                <b>{describeItem(it).split(' ').slice(0, 3).join(' ')}</b> pode virar: {equivalents(it, p.rules, 3).map((e) => `${e.food.name.split(' ').slice(0, 2).join(' ')} (${e.g} g)`).join(' · ')}
                              </div>
                            ))}
                            {m.options.length > 0 && <div className="tiny muted">+ {m.options.length} refeição(ões) substituta(s) completas</div>}
                          </div>
                        ) : (
                          <div className="row" style={{ gap: 6, marginTop: 10 }}>
                            <button className="btn btn-line btn-sm" onClick={() => setSwapFor(m.id)}><ArrowLeftRight size={12} /> Trocar</button>
                            {p.rules.recipes && matchRecipes(m, p).some((x) => x.status === 'ok') && (
                              <button className="btn btn-line btn-sm" onClick={() => setRecipe(matchRecipes(m, p)[0])}><ChefHat size={12} /> Virar receita</button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}

              {tab === 'receitas' && visible(p, 'receitas') && (
                <>
                  <h2 style={{ fontSize: 24, marginBottom: 4 }}>Sua semana</h2>
                  <div className="small muted" style={{ marginBottom: 12 }}>Receitas do Sazonal Chef ajustadas ao seu plano</div>
                  {menu.slice(day, day + 3).map((d, i) => (
                    <div key={i} style={{ marginBottom: 14 }}>
                      <div className="tiny strong muted" style={{ marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.08em' }}>{i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : 'Depois de amanhã'}</div>
                      {d.filter((s) => s.match).map((s) => (
                        <button key={s.meal.id} className="app-meal row" style={{ width: '100%', textAlign: 'left', gap: 12 }} onClick={() => setRecipe(s.match!)}>
                          <div style={{ width: 46, height: 46, borderRadius: 14, display: 'grid', placeItems: 'center', fontSize: 24, background: `hsl(${s.match!.recipe.hue} 55% 92%)` }}>{s.match!.recipe.emoji}</div>
                          <div style={{ flex: 1 }}><div className="tiny muted">{s.meal.name}</div><b className="small">{s.match!.recipe.name}</b><div className="tiny muted num">{s.match!.recipe.minutes} min · {fmt(s.match!.macros.kcal)} kcal</div></div>
                        </button>
                      ))}
                    </div>
                  ))}
                </>
              )}

              {tab === 'compras' && visible(p, 'receitas') && (
                <>
                  <h2 style={{ fontSize: 24, marginBottom: 4 }}>Lista de compras</h2>
                  <div className="small muted" style={{ marginBottom: 12 }}>Para 7 dias, gerada do seu cardápio</div>
                  {Object.entries(shop).map(([aisle, lines]) => (
                    <div key={aisle} className="app-meal">
                      <b className="small">{aisle}</b>
                      {lines.map((l) => (
                        <label key={l.food.id} className="row between small" style={{ padding: '6px 0', cursor: 'pointer', textDecoration: bought[l.food.id] ? 'line-through' : undefined, color: bought[l.food.id] ? 'var(--faint)' : undefined }}>
                          <span className="row" style={{ gap: 8 }}><input type="checkbox" checked={!!bought[l.food.id]} onChange={() => setBought({ ...bought, [l.food.id]: !bought[l.food.id] })} style={{ accentColor: 'var(--ink)' }} />{l.food.name.replace(/ (cozid[oa]|grelhad[oa]|assad[oa]|refogad[oa])$/, '')}</span>
                          <span className="num tiny strong">{buyQty(l)}</span>
                        </label>
                      ))}
                    </div>
                  ))}
                </>
              )}

              {tab === 'evolucao' && (
                <>
                  <h2 style={{ fontSize: 24, marginBottom: 12 }}>Sua evolução</h2>
                  {visible(p, 'evolucao') ? <div className="app-meal"><LineChart points={p.weights.map((x) => ({ x: x.d.split('/')[0], y: x.kg }))} unit="kg" h={180} /></div>
                    : <div className="app-meal small muted">Seu nutri vai conversar sobre a sua evolução na próxima consulta. Continue registrando o peso por aqui.</div>}
                  <div className="app-meal">
                    <b className="small">Registrar peso de hoje</b>
                    <div className="row" style={{ gap: 6, marginTop: 8 }}>
                      <input className="input num" placeholder="kg" value={kg} onChange={(e) => setKg(e.target.value)} />
                      <button className="btn btn-ink btn-sm" onClick={() => { const val = Number(kg.replace(',', '.')); if (!val || val < 25) return toast('Informe o peso em kg.'); update(p.id, (d) => { d.weights.push({ d: shortDate(isoDay(0)), kg: val }); d.weightKg = val; d.lastCheckinDays = 0; }); setKg(''); toast('Peso registrado. Seu nutri já vê no painel.'); }}>Salvar</button>
                    </div>
                  </div>
                  <div className="app-meal">
                    <div className="row" style={{ gap: 8 }}><Camera size={15} /><b className="small">Fotos de acompanhamento</b></div>
                    <div className="tiny muted" style={{ margin: '4px 0 8px' }}>Frente, lados e costas, mesma luz e roupa. Só seu nutri vê.</div>
                    <button className="btn btn-line btn-sm" onClick={() => {
                      const k = p.photos.length;
                      update(p.id, (d) => { d.photos = d.photos.filter((x) => x.date !== isoDay(0)); POSES.forEach((ps) => d.photos.push({ id: `ph${uid()}`, date: isoDay(0), pose: ps.id, src: silhouette(ps.id, { waist: 33, hip: 47, belly: 5 }, d.hue), demo: true })); d.assessmentRequested = false; });
                      toast(k ? '4 fotos enviadas. Seu nutri pode comparar com as anteriores.' : '4 fotos enviadas.');
                    }}>Enviar 4 fotos (demo)</button>
                  </div>
                  {fb ? (
                    <div className="app-meal">
                      <b className="small">Feedback da semana</b>
                      {([['adherence', 'Quanto do plano você seguiu?', 0, 100, 5, '%'], ['hunger', 'Fome (1 pouca · 5 muita)', 1, 5, 1, ''], ['energy', 'Energia (1 baixa · 5 ótima)', 1, 5, 1, ''], ['sleepH', 'Horas de sono por noite', 4, 10, 0.5, ' h']] as const).map(([k, l, mn, mx, st, u]) => (
                        <div key={k} className="field" style={{ marginTop: 8 }}><label>{l}: <b>{fmt(fb[k], 1)}{u}</b></label><input type="range" min={mn} max={mx} step={st} value={fb[k]} onChange={(e) => setFb({ ...fb, [k]: Number(e.target.value) })} /></div>
                      ))}
                      <div className="field" style={{ marginTop: 8 }}><label>Intestino</label><select className="input" value={fb.bowel} onChange={(e) => setFb({ ...fb, bowel: e.target.value })}>{['Regular', 'Preso', 'Solto', 'Irregular'].map((x) => <option key={x}>{x}</option>)}</select></div>
                      <textarea className="input" rows={3} style={{ marginTop: 8 }} placeholder="Como foi a semana? Algo para ajustar?" value={fb.comment} onChange={(e) => setFb({ ...fb, comment: e.target.value })} />
                      <button className="btn btn-ink btn-sm" style={{ marginTop: 8, width: '100%', justifyContent: 'center' }} onClick={() => {
                        update(p.id, (d) => { d.feedbacks.unshift({ id: `fb${uid()}`, date: isoDay(0), ...fb, score: feedbackScore(fb), weightKg: d.weights[d.weights.length - 1]?.kg ?? d.weightKg, photos: d.photos.filter((x) => x.date === isoDay(0)).length, seen: false }); d.feedbackPending = true; d.lastCheckinDays = 0; });
                        setFb(null); toast('Feedback enviado ao seu nutri.');
                      }}>Enviar feedback</button>
                    </div>
                  ) : (
                    <button className="btn btn-ink" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setFb({ hunger: 3, energy: 3, sleepH: 7, adherence: 80, bowel: 'Regular', comment: '' })}>Responder feedback da semana</button>
                  )}
                  <div className="app-meal row between" style={{ marginTop: 10 }}><span className="small">Adesão nesta semana</span><b className="num">{p.adherence.length ? fmt(p.adherence.slice(-7).reduce((x, y) => x + y, 0) / 7) : '—'}%</b></div>
                </>
              )}

              {tab === 'chat' && (
                <>
                  <div className="row" style={{ gap: 10, marginBottom: 16 }}>
                    <div className="avatar" style={{ background: 'var(--ink)', color: '#cfe0c9' }}>AG</div>
                    <div><b>Aron · Nutricionista</b><div className="tiny muted">Responde em até 24 h úteis</div></div>
                  </div>
                  {p.chat.length === 0 && <div className="small muted">Nenhuma mensagem ainda.</div>}
                  {p.chat.map((c, i) => (
                    <div key={i} className={`bubble ${c.from === 'pac' ? 'me' : 'them'}`}>{c.text}<div className="tiny" style={{ opacity: .6, marginTop: 2 }}>{c.at}</div></div>
                  ))}
                </>
              )}
            </div>
            <div className="app-tabbar">
              {([['hoje', Home, 'Hoje'], ['receitas', ChefHat, 'Receitas'], ['compras', ShoppingBasket, 'Compras'], ['evolucao', LineIcon, 'Evolução'], ['chat', MessageCircle, 'Nutri']] as const).filter(([id]) => visible(p, 'receitas') || (id !== 'receitas' && id !== 'compras')).map(([id, Icon, l]) => (
                <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><Icon size={20} strokeWidth={1.8} />{l}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid" style={{ alignContent: 'start' }}>
          <div className="card pad">
            <h3 style={{ fontSize: 19 }}>Como o paciente usa</h3>
            <ul className="small" style={{ paddingLeft: 18, margin: '10px 0 0', display: 'grid', gap: 8 }}>
              <li><b>Hoje:</b> o plano certo para o dia (treino ou descanso), com check de cada refeição. Isso alimenta a adesão e o radar do nutri.</li>
              <li><b>Trocar:</b> só as trocas que você liberou, com gramatura já recalculada. Ele não edita a dieta.</li>
              <li><b>Virar receita:</b> a refeição vira um prato do Sazonal Chef com a porção ajustada aos macros.</li>
              <li><b>Compras:</b> lista da semana por corredor, com quantidades para comprar (cru).</li>
              <li><b>Nutri:</b> conversa direta. As mensagens aparecem no seu radar.</li>
            </ul>
          </div>
          <div className="card pad">
            <h3 style={{ fontSize: 19 }}>Responder como nutricionista</h3>
            <p className="small muted" style={{ marginTop: 4 }}>Teste a conversa: sua mensagem aparece no app de {first}.</p>
            <div className="row" style={{ gap: 8 }}>
              <input className="input" placeholder={`Mensagem para ${first}`} value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
              <button className="btn btn-ink" onClick={() => { send(); setTab('chat'); }}><Send size={14} /></button>
            </div>
          </div>
        </div>
      </div>
      {recipe && <RecipeDrawer m={recipe} onClose={() => setRecipe(null)} />}
    </>
  );
}
