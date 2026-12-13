import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { GROUP_LABEL, type Food, type Group } from '../data/foods';
import { useStore } from '../store';
import { fmt, uid } from '../engine';
import { Modal } from '../ui';
import { registerFoods } from '../data/library';

const AISLE: Record<Group, Food['aisle']> = {
  cereais: 'Mercearia', leguminosas: 'Mercearia', proteinas: 'Açougue e peixaria', laticinios: 'Laticínios e ovos', frutas: 'Hortifrúti',
  hortalicas: 'Hortifrúti', gorduras: 'Mercearia', outros: 'Mercearia', suplementos: 'Mercearia',
};
const TAGS = [['lactose', 'Contém lactose'], ['gluten', 'Contém glúten'], ['animal', 'Origem animal'], ['peixe', 'Peixe/frutos do mar'], ['oleaginosa', 'Oleaginosas'], ['suino', 'Carne suína']] as const;

// Cadastro de alimento próprio (receita do consultório, produto industrializado, rótulo)
export default function FoodForm({ onClose, onCreated, initial, presetName }: { onClose: () => void; onCreated?: (f: Food) => void; initial?: Food; presetName?: string }) {
  const { updateLib, toast } = useStore();
  const [f, setF] = useState({
    name: initial?.name ?? presetName ?? '', group: (initial?.group ?? 'cereais') as Group, unit: initial?.unit ?? 'g',
    kcal: initial?.kcal ?? 0, cho: initial?.cho ?? 0, ptn: initial?.ptn ?? 0, lip: initial?.lip ?? 0, fib: initial?.fib ?? 0,
    mLabel: initial?.measures[0]?.label ?? 'porção', mG: initial?.measures[0]?.g ?? 100, tags: (initial?.tags ?? []) as string[],
  });
  const calc = f.cho * 4 + f.ptn * 4 + f.lip * 9;
  const kcal = f.kcal || Math.round(calc);
  const diff = kcal ? Math.abs(calc - kcal) / kcal : 0;
  const set = (k: keyof typeof f, v: unknown) => setF({ ...f, [k]: v });
  const num = (k: 'kcal' | 'cho' | 'ptn' | 'lip' | 'fib' | 'mG', l: string) => (
    <div className="field"><label>{l}</label><input className="input num" type="number" step="0.1" min={0} value={f[k] || ''} onChange={(e) => set(k, Number(e.target.value))} /></div>
  );
  const save = () => {
    if (f.name.trim().length < 3) return toast('Dê um nome ao alimento (mín. 3 letras).');
    if (!f.mG) return toast('Informe a medida caseira em gramas.');
    const food: Food = {
      id: initial?.id ?? `u-${uid()}`, name: f.name.trim(), group: f.group, unit: f.unit as Food['unit'], kcal, cho: f.cho, ptn: f.ptn, lip: f.lip, fib: f.fib,
      measures: [{ label: f.mLabel.trim() || 'porção', g: f.mG }], aisle: AISLE[f.group], tags: f.tags as Food['tags'],
    };
    updateLib((l) => { const i = l.customFoods.findIndex((x) => x.id === food.id); if (i >= 0) l.customFoods[i] = food; else l.customFoods.push(food); });
    registerFoods([food]); // disponível já para o motor
    onCreated?.(food);
    toast(initial ? 'Alimento atualizado.' : `“${food.name}” criado em Meus alimentos.`);
    onClose();
  };
  return (
    <Modal title={initial ? 'Editar alimento' : 'Criar alimento'} sub="Valores por 100 g (ou 100 ml), como no rótulo ou na ficha técnica" onClose={onClose}
      foot={<><button className="btn btn-line" onClick={onClose}>Cancelar</button><button className="btn btn-ink" onClick={save}>Salvar alimento</button></>}>
      <div className="field"><label>Nome</label><input className="input" autoFocus placeholder="Ex.: Pão de queijo fit da padaria X" value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
      <div className="grid g2" style={{ gap: 12 }}>
        <div className="field"><label>Grupo (define as trocas e o equivalente)</label>
          <select className="input" value={f.group} onChange={(e) => set('group', e.target.value)}>{(Object.keys(GROUP_LABEL) as Group[]).map((g) => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}</select>
        </div>
        <div className="field"><label>Unidade</label><div className="seg"><button className={f.unit === 'g' ? 'on' : ''} onClick={() => set('unit', 'g')}>gramas</button><button className={f.unit === 'ml' ? 'on' : ''} onClick={() => set('unit', 'ml')}>mililitros</button></div></div>
      </div>
      <div className="fgrid">{num('cho', 'Carboidrato (g)')}{num('ptn', 'Proteína (g)')}{num('lip', 'Gordura (g)')}{num('fib', 'Fibras (g)')}{num('kcal', 'Energia (kcal)')}</div>
      <div className="tiny muted">Pela soma 4/4/9: <b className="num">{fmt(calc)} kcal</b>. {f.kcal ? '' : 'Se deixar a energia em branco, usamos esse valor.'}</div>
      {f.kcal > 0 && diff > 0.15 && <div className="pill amber"><AlertTriangle size={12} /> A energia informada difere {fmt(diff * 100)}% da soma dos macros. Confira o rótulo (álcool ou poliol podem explicar).</div>}
      <div className="grid g2" style={{ gap: 12 }}>
        <div className="field"><label>Medida caseira</label><input className="input" value={f.mLabel} onChange={(e) => set('mLabel', e.target.value)} placeholder="unidade, fatia, colher de sopa" /></div>
        {num('mG', `Peso da medida (${f.unit})`)}
      </div>
      <div className="field"><label>Restrições (bloqueia para quem tem a restrição)</label>
        <div className="row wrap" style={{ gap: 6 }}>{TAGS.map(([t, l]) => <button key={t} className={`chip ${f.tags.includes(t) ? 'on' : ''}`} onClick={() => set('tags', f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t])}>{l}</button>)}</div>
      </div>
    </Modal>
  );
}
