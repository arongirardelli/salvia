import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { seedPatients, templateVariants, extraTemplateVariants } from './data/seed';
import { registerFoods, seedLibrary, type Library } from './data/library';
import type { Patient } from './engine';

const KEY = 'salvia-demo-v4';
const LIB = 'salvia-lib-v2';
export type View = 'hoje' | 'pacientes' | 'paciente' | 'agenda' | 'feedbacks' | 'academia' | 'biblioteca' | 'app' | 'dados';
export type Route = { view: View; patientId?: string; tab?: string };

type Ctx = {
  patients: Patient[];
  lib: Library;
  route: Route;
  go: (r: Route) => void;
  update: (id: string, fn: (p: Patient) => void) => void;
  addPatient: (p: Patient) => void;
  // Importação em lote: novos pacientes e atualizações numa única gravação
  bulk: (add: Patient[], upd: Record<string, (p: Patient) => void>, remove?: string[]) => void;
  updateLib: (fn: (l: Library) => void) => void;
  reset: () => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
  // Histórico por paciente: desfazer e refazer, e a hora do último salvamento automático
  undo: (id: string) => void;
  redo: (id: string) => void;
  canUndo: (id: string) => boolean;
  canRedo: (id: string) => boolean;
  savedAt: number | null;
};
const C = createContext<Ctx>(null as unknown as Ctx);

function load<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch { /* storage indisponível */ }
  return fallback();
}
const freshLib = () => seedLibrary(templateVariants(), extraTemplateVariants());

export function StoreProvider({ children }: { children: ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>(() => load(KEY, seedPatients));
  const [lib, setLib] = useState<Library>(() => {
    const l = load(LIB, freshLib); registerFoods(l.customFoods);
    // nome corrigido (Aaron → Aron) em bibliotecas já salvas no navegador
    if (l.brand?.name?.includes('Aaron')) l.brand = { ...l.brand, name: l.brand.name.replace('Aaron', 'Aron') };
    return l;
  });
  const [route, setRoute] = useState<Route>({ view: 'hoje' });
  const [toastMsg, setToast] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [, bump] = useState(0);
  const now = useRef(patients); now.current = patients;
  const past = useRef<Record<string, Patient[]>>({});
  const future = useRef<Record<string, Patient[]>>({});
  const lastPush = useRef<Record<string, number>>({});
  // Digitação contínua vira um único passo de desfazer (agrupa alterações a menos de 1 s)
  const remember = (id: string) => {
    const t = Date.now(), cur = now.current.find((p) => p.id === id);
    if (cur && t - (lastPush.current[id] ?? 0) > 1000) { const st = (past.current[id] ??= []); st.push(cur); if (st.length > 60) st.shift(); }
    lastPush.current[id] = t; future.current[id] = [];
  };
  const swap = (id: string, from: Record<string, Patient[]>, to: Record<string, Patient[]>) => {
    const prev = from[id]?.pop(), cur = now.current.find((p) => p.id === id);
    if (!prev || !cur) return;
    (to[id] ??= []).push(cur); lastPush.current[id] = 0;
    setPatients((all) => all.map((p) => (p.id === id ? prev : p)));
    setSavedAt(Date.now()); bump((n) => n + 1);
  };

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(patients)); } catch { setToast('Armazenamento do navegador cheio: remova algumas fotos enviadas.'); }
  }, [patients]);
  useEffect(() => {
    registerFoods(lib.customFoods);
    try { localStorage.setItem(LIB, JSON.stringify(lib)); } catch { /* ignore */ }
  }, [lib]);

  const value: Ctx = {
    patients, lib, route, toastMsg,
    go: (r) => { setRoute(r); window.scrollTo({ top: 0 }); },
    update: (id, fn) => {
      remember(id);
      setPatients((all) => all.map((p) => {
        if (p.id !== id) return p;
        const copy = structuredClone(p);
        fn(copy);
        return copy;
      }));
      setSavedAt(Date.now());
    },
    undo: (id) => swap(id, past.current, future.current),
    redo: (id) => swap(id, future.current, past.current),
    canUndo: (id) => (past.current[id]?.length ?? 0) > 0,
    canRedo: (id) => (future.current[id]?.length ?? 0) > 0,
    savedAt,
    addPatient: (p) => setPatients((all) => [...all, p]),
    bulk: (add, upd, remove = []) => setPatients((all) => [...all.filter((p) => !remove.includes(p.id)).map((p) => { const fn = upd[p.id]; if (!fn) return p; const c = structuredClone(p); fn(c); return c; }), ...add]),
    updateLib: (fn) => setLib((l) => { const c = structuredClone(l); fn(c); return c; }),
    reset: () => { past.current = {}; future.current = {}; setPatients(seedPatients()); setLib(freshLib()); setRoute({ view: 'hoje' }); },
    toast: (msg) => { setToast(msg); window.setTimeout(() => setToast(null), 2800); },
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
export const useStore = () => useContext(C);
export const usePatient = (id?: string) => useStore().patients.find((p) => p.id === id);
