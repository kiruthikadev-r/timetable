import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, X, Rocket } from 'lucide-react';

export default function GettingStarted({ steps }) {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem('tt_checklist_hidden') === 'true';
    } catch {
      return false;
    }
  });

  const done = steps.filter((s) => s.done).length;
  const allDone = done === steps.length;

  if (hidden || allDone) return null;

  const hide = () => {
    setHidden(true);
    try {
      localStorage.setItem('tt_checklist_hidden', 'true');
    } catch {
      // ignore — purely a per-browser convenience, safe to skip if storage is unavailable
    }
  };

  return (
    <div className="mb-6 rounded-xl border border-brand-200 bg-brand-50/50 p-5">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Rocket size={18} className="text-brand-600" />
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Getting Started</h2>
            <p className="text-xs text-slate-500">
              {done} of {steps.length} steps complete
            </p>
          </div>
        </div>
        <button onClick={hide} className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-600">
          <X size={16} />
        </button>
      </div>

      <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white">
        <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {steps.map((s) => (
          <li key={s.label}>
            <Link
              to={s.to}
              className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${s.done ? 'text-slate-400' : 'text-slate-700 hover:bg-white'}`}
            >
              {s.done ? <CheckCircle2 size={16} className="shrink-0 text-emerald-500" /> : <Circle size={16} className="shrink-0 text-slate-300" />}
              <span className={s.done ? 'line-through' : ''}>{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
