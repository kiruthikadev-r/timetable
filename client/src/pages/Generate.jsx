import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, RefreshCw, CheckCircle2, AlertTriangle, MinusCircle, XCircle, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { handleError, useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import { Field, Select, PrimaryButton, SecondaryButton } from '../components/FormControls';
import EmptyState from '../components/EmptyState';

const ICONS = { success: CheckCircle2, partial: AlertTriangle, skipped: MinusCircle, failed: XCircle };
const ICON_COLOR = { success: 'text-emerald-600', partial: 'text-amber-600', skipped: 'text-slate-400', failed: 'text-red-600' };

// Keyed per-user so a shared browser never shows one account's last run to
// another; this page's results/selection otherwise live only in component
// state, which React throws away on navigate-away-and-back (e.g. View a
// result -> Back from the detail page), so a run is persisted here across
// that remount and restored on mount if present.
const RUN_STORAGE_PREFIX = 'generate:lastRun:';

const loadSavedRun = (userId) => {
  if (!userId) return null;
  try {
    const raw = sessionStorage.getItem(RUN_STORAGE_PREFIX + userId);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveRun = (userId, run) => {
  if (!userId) return;
  try {
    sessionStorage.setItem(RUN_STORAGE_PREFIX + userId, JSON.stringify(run));
  } catch {
    // storage unavailable (quota, private mode) - losing the restore is non-fatal
  }
};

const clearSavedRun = (userId) => {
  if (!userId) return;
  try {
    sessionStorage.removeItem(RUN_STORAGE_PREFIX + userId);
  } catch {
    // ignore
  }
};

export default function Generate() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'superadmin';
  const savedRun = loadSavedRun(user?.id);
  const [years, setYears] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [scope, setScope] = useState(savedRun?.scope || 'class');
  const [academicYear, setAcademicYear] = useState(savedRun?.academicYear || '');
  const [department, setDepartment] = useState(savedRun?.department ?? (user?.department || ''));
  const [classId, setClassId] = useState(savedRun?.classId || '');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(savedRun?.report || null);

  useEffect(() => {
    api.get('/academic-years').then((res) => {
      setYears(res.data.data);
      // Only fall back to the first academic year when nothing (including a
      // restored run) has already picked one.
      setAcademicYear((prev) => prev || (res.data.data[0] && res.data.data[0]._id) || '');
    });
    if (isSuperAdmin) api.get('/departments', { params: { limit: 100 } }).then((res) => setDepartments(res.data.data));
  }, [isSuperAdmin]);

  useEffect(() => {
    const params = { limit: 200 };
    if (department) params.department = department;
    if (academicYear) params.academicYear = academicYear;
    api.get('/classes', { params }).then((res) => setClasses(res.data.data));
  }, [department, academicYear]);

  const generate = async () => {
    if (!academicYear) return toast.error('Select an academic year');
    setLoading(true);
    setReport(null);
    try {
      const body = { academicYear };
      if (scope === 'class') body.classId = classId;
      if (scope === 'department') body.departmentId = department;
      if (scope === 'all') body.all = true;
      const res = await api.post('/timetables/generate', body);
      setReport(res.data.data);
      saveRun(user?.id, { scope, academicYear, department, classId, report: res.data.data });
      toast.success('Generation complete');
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  };

  const startNewGeneration = () => {
    clearSavedRun(user?.id);
    setReport(null);
    setScope('class');
    setDepartment(user?.department || '');
    setClassId('');
  };

  return (
    <div>
      <PageHeader title="Generate Timetable" description="Run the constraint-based scheduling engine for one class, a department, or the whole college" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-1">
          <Field label="Academic Year" required>
            <Select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)}>
              {years.map((y) => (
                <option key={y._id} value={y._id}>
                  {y.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Scope" required>
            <Select value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="class">Single Class</option>
              {isSuperAdmin ? <option value="department">Entire Department</option> : null}
              {isSuperAdmin ? <option value="all">All Departments</option> : null}
              {!isSuperAdmin ? <option value="department">My Department</option> : null}
            </Select>
          </Field>

          {isSuperAdmin && (scope === 'class' || scope === 'department') && (
            <Field label="Department" required>
              <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          {scope === 'class' && (
            <Field label="Class" required>
              <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                <option value="">Select class</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.displayName}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <PrimaryButton onClick={generate} disabled={loading} className="mt-2 w-full justify-center">
            <CalendarCheck size={16} /> {loading ? 'Generating...' : 'Generate Timetable'}
          </PrimaryButton>
        </div>

        <div className="lg:col-span-2">
          {!report ? (
            <EmptyState icon={RefreshCw} title="No generation run yet" message="Configure a scope on the left and run the generator to see results here." />
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">Results from your last run — click View on a card, then come back here to pick another.</p>
                <SecondaryButton onClick={startNewGeneration} className="shrink-0">
                  <RotateCcw size={14} /> Start New Generation
                </SecondaryButton>
              </div>
              {report.map((r) => {
                const Icon = ICONS[r.status] || CheckCircle2;
                return (
                  <div key={r.classId} className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                    <div className="flex items-start gap-3">
                      <Icon size={20} className={`mt-0.5 shrink-0 ${ICON_COLOR[r.status] || 'text-emerald-600'}`} />
                      <div>
                        <p className="font-medium text-slate-800">{r.displayName}</p>
                        {r.reason && <p className="text-sm text-slate-500">{r.reason}</p>}
                        {r.entriesCreated !== undefined && <p className="text-sm text-slate-500">{r.entriesCreated} periods scheduled</p>}
                        {r.unresolved?.length > 0 && (
                          <ul className="mt-1 list-inside list-disc text-sm text-amber-700">
                            {r.unresolved.map((u, i) => (
                              <li key={i}>{u}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                    {r.timetableId && (
                      <Link to={`/timetables/${r.timetableId}`} className="text-sm font-medium text-brand-600 hover:text-brand-700">
                        View
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
