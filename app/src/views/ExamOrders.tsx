import { useState } from 'react';
import { BookmarkPlus, ClipboardCopy, FlaskConical, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../store';
import { toTrash } from '../trash';
import { uid, type ExamOrder, type Patient } from '../engine';
import { brDate, EXAM, isoDay } from '../clinic';
import { SEED_EXAM_LISTS } from '../data/library';
import { Empty, Modal, Section } from '../ui';
import { EXAM_GROUPS } from './ExamsTab';

// Pedidos de exame: o nutri pede, o paciente coleta, e o resultado é lançado a partir do pedido.
export default function ExamOrders({ p, onRegister }: { p: Patient; onRegister: (o: ExamOrder) => void }) {
  const { update, updateLib, lib, toast } = useStore();
  const [form, setForm] = useState<ExamOrder | null>(null);
  const [listName, setListName] = useState('');
  const lists = lib.examLists ?? SEED_EXAM_LISTS;
  const orders = [...(p.examOrders ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const text = (o: ExamOrder) => `Solicito para ${p.name}:\n${o.items.map((id) => `• ${EXAM[id].name}`).join('\n')}${o.note ? `\n\nObservação: ${o.note}` : ''}\n\n${lib.brand?.name ?? 'Nutricionista'} · ${lib.brand?.reg ?? ''} · ${brDate(o.date)}`;
  const toggle = (id: string) => form && setForm({ ...form, items: form.items.includes(id) ? form.items.filter((x) => x !== id) : [...form.items, id] });

  return (
    <div className="grid" style={{ gap: 14 }}>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn btn-ink" onClick={() => setForm({ id: `eo${uid()}`, date: isoDay(0), items: [], note: '', status: 'pendente' })}><Plus size={15} /> Novo pedido</button>
        <span className="small muted">Peça os exames, copie o texto para o paciente e lance o resultado a partir do pedido.</span>
      </div>
      {orders.length === 0 && <div className="card pad"><Empty icon={<FlaskConical size={22} />} eyebrow="Primeiro pedido" title="Nenhum pedido de exames" why="Monte o pedido a partir de uma lista salva (check-up metabólico, ferro e vitaminas) ou marque os exames um a um. Quando o laudo chegar, o pedido abre o lançamento só com o que foi pedido." /></div>}
      {orders.map((o) => (
        <Section key={o.id} title={`Pedido de ${brDate(o.date)}`} sub={`${o.items.length} exames${o.note ? ` · ${o.note}` : ''}`}
          right={<span className={`pill ${o.status === 'recebido' ? '' : 'amber'}`}>{o.status === 'recebido' ? 'Resultado lançado' : 'Aguardando resultado'}</span>}>
          <div className="row wrap" style={{ gap: 6 }}>{o.items.map((id) => <span key={id} className="chip">{EXAM[id].name}</span>)}</div>
          <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
            {o.status === 'pendente' && <button className="btn btn-ink btn-sm" onClick={() => onRegister(o)}><FlaskConical size={13} /> Lançar resultados</button>}
            <button className="btn btn-line btn-sm" onClick={() => { navigator.clipboard?.writeText(text(o)); toast('Pedido copiado: cole no WhatsApp ou no e-mail do paciente.'); }}><ClipboardCopy size={13} /> Copiar pedido</button>
            <button className="btn btn-ghost btn-sm" onClick={() => { update(p.id, (d) => { toTrash(d, 'pedido', `Pedido de ${brDate(o.date)}`, o); d.examOrders = (d.examOrders ?? []).filter((x) => x.id !== o.id); }); toast('Pedido movido para a lixeira (30 dias).'); }}><Trash2 size={13} /> Excluir</button>
          </div>
        </Section>
      ))}

      {form && (
        <Modal wide title="Novo pedido de exames" sub="Comece por uma lista salva ou marque um a um" onClose={() => setForm(null)}
          foot={<><button className="btn btn-line" onClick={() => setForm(null)}>Cancelar</button><button className="btn btn-ink" onClick={() => {
            if (!form.items.length) return toast('Marque pelo menos um exame.');
            update(p.id, (d) => { d.examOrders = [...(d.examOrders ?? []), form]; }); setForm(null); toast('Pedido criado. Copie o texto para enviar ao paciente.');
          }}>Criar pedido</button></>}>
          <div className="eyebrow" style={{ marginBottom: 6 }}>Listas salvas</div>
          <div className="row wrap" style={{ gap: 6, marginBottom: 14 }}>
            {lists.map((l) => <button key={l.id} className="chip" onClick={() => setForm({ ...form, items: [...new Set([...form.items, ...l.items])] })}><Plus size={11} /> {l.name} · {l.items.length}</button>)}
          </div>
          {EXAM_GROUPS.map(([g, ids]) => (
            <div key={g} style={{ marginBottom: 10 }}>
              <div className="tiny strong muted" style={{ marginBottom: 6 }}>{g.toUpperCase()}</div>
              <div className="row wrap" style={{ gap: 6 }}>{ids.map((id) => <button key={id} className={`chip ${form.items.includes(id) ? 'on' : ''}`} onClick={() => toggle(id)}>{EXAM[id].name}</button>)}</div>
            </div>
          ))}
          <div className="fgrid" style={{ marginTop: 6 }}>
            <div className="field"><label>Data do pedido</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div className="field" style={{ gridColumn: 'span 2' }}><label>Observação (jejum, laboratório…)</label><input className="input" value={form.note} placeholder="Ex.: jejum de 8 h" onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
          </div>
          <div className="row wrap" style={{ gap: 8, marginTop: 6 }}>
            <input className="input" style={{ width: 240 }} placeholder="Nome para salvar esta seleção" value={listName} onChange={(e) => setListName(e.target.value)} />
            <button className="btn btn-line btn-sm" onClick={() => {
              if (!form.items.length || !listName.trim()) return toast('Marque os exames e dê um nome à lista.');
              updateLib((l) => { l.examLists = [...(l.examLists ?? SEED_EXAM_LISTS), { id: `el${uid()}`, name: listName.trim(), items: form.items }]; });
              setListName(''); toast('Lista salva na Biblioteca › Modelos de conduta.');
            }}><BookmarkPlus size={13} /> Salvar como lista modelo</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
