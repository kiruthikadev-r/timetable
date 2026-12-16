import { CalendarClock, CalendarCheck, Users, BarChart3 } from 'lucide-react';
import GradientBackground from './GradientBackground';

const FEATURES = [
  { icon: CalendarCheck, text: 'Constraint-based timetable generation in seconds' },
  { icon: Users, text: 'Role-based access for Admins, HODs and Faculty' },
  { icon: BarChart3, text: 'Live workload, conflict and utilization reports' },
];

export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen w-full">
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#FF9DF0] via-[#CA9AE4] to-[#6a3797] p-12 text-white lg:flex">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-blob absolute -left-16 -top-16 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="animate-blob absolute right-[-4rem] top-1/3 h-80 w-80 rounded-full bg-lime-400/25 blur-3xl [animation-delay:4s]" />
          <div className="animate-blob absolute bottom-[-5rem] left-1/4 h-72 w-72 rounded-full bg-[#9992E0]/40 blur-3xl [animation-delay:8s]" />
        </div>
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle at 20% 20%, white 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 backdrop-blur">
            <CalendarClock size={24} />
          </div>
          <span className="text-lg font-semibold">Smart College Timetable</span>
        </div>

        <div className="relative z-10">
          <h2 className="max-w-md text-3xl font-semibold leading-tight">
            Generate conflict-free timetables across every department, instantly.
          </h2>
          <div className="mt-10 space-y-5">
            {FEATURES.map((f) => (
              <div key={f.text} className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <f.icon size={18} />
                </div>
                <p className="text-sm text-white/80">{f.text}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/60">© {new Date().getFullYear()} Smart College Timetable Management System</p>
      </div>

      <GradientBackground className="flex w-full items-center justify-center bg-[#FBF2FB] px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#9992E0] text-white">
              <CalendarClock size={22} />
            </div>
            <span className="text-lg font-semibold text-[#2c1a3d]">Smart College Timetable</span>
          </div>
          {children}
        </div>
      </GradientBackground>
    </div>
  );
}
