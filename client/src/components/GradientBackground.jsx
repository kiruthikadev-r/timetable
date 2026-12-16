export default function GradientBackground({ className = '', children }) {
  return (
    <div className={`relative ${className}`}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="animate-blob absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#FF9DF0]/40 blur-3xl" />
        <div className="animate-blob absolute right-[-5rem] top-1/4 h-96 w-96 rounded-full bg-[#9992E0]/35 blur-3xl [animation-delay:3s]" />
        <div className="animate-blob absolute bottom-[-6rem] left-1/3 h-80 w-80 rounded-full bg-lime-400/30 blur-3xl [animation-delay:6s]" />
        <div className="animate-blob absolute bottom-0 right-1/4 h-64 w-64 rounded-full bg-[#CA9AE4]/30 blur-3xl [animation-delay:9s]" />
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}
