import { isoDay, type Appt, type Assessment, type Exam, type Photo } from './clinic';
import { uid, type ExamOrder, type Patient, type TrashItem, type TrashKind } from './engine';

// Lixeira: o que foi excluído da ficha fica 30 dias e pode ser restaurado.
export const TRASH_DAYS = 30;
export const KIND_LABEL: Record<TrashKind, string> = { avaliacao: 'Avaliação', exame: 'Exames', foto: 'Foto', nota: 'Nota', agendamento: 'Agendamento', pedido: 'Pedido de exames' };

export const RESTORED: Record<TrashKind, string> = { avaliacao: 'Avaliação restaurada', exame: 'Exames restaurados', foto: 'Foto restaurada', nota: 'Nota restaurada', agendamento: 'Agendamento restaurado', pedido: 'Pedido restaurado' };

export function toTrash(d: Patient, kind: TrashKind, label: string, data: unknown) {
  d.trash = [{ id: `tr${uid()}`, kind, label, at: isoDay(0), data }, ...(d.trash ?? [])];
}
export const daysLeft = (t: TrashItem) => TRASH_DAYS - Math.round((Date.parse(`${isoDay(0)}T12:00:00`) - Date.parse(`${t.at}T12:00:00`)) / 864e5);
export const liveTrash = (p: Patient) => (p.trash ?? []).filter((t) => daysLeft(t) > 0);

export function restore(d: Patient, id: string) {
  const t = (d.trash ?? []).find((x) => x.id === id);
  if (!t) return;
  switch (t.kind) {
    case 'avaliacao': d.assessments.push(t.data as Assessment); break;
    case 'exame': d.exams.push(t.data as Exam); break;
    case 'foto': d.photos.push(t.data as Photo); break;
    case 'nota': d.notes.unshift(t.data as Patient['notes'][number]); break;
    case 'agendamento': d.appts.push(t.data as Appt); break;
    case 'pedido': d.examOrders = [...(d.examOrders ?? []), t.data as ExamOrder]; break;
  }
  d.trash = (d.trash ?? []).filter((x) => x.id !== id);
}
