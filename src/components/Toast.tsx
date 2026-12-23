export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-6 right-6 z-50 pointer-events-none crt-toast">
      <div className="px-gutter-md py-gutter-sm bg-surface-container border border-primary/70 shadow-2xl flex items-center gap-gutter-sm">
        <span className="w-2 h-2 rounded-full bg-primary phosphor-glow" />
        <span className="font-mono text-mono-sm text-primary uppercase tracking-wider">{message}</span>
      </div>
    </div>
  );
}