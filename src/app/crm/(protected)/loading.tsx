export default function CrmLoading() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Cargando módulo...">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="h-3 w-24 rounded-full bg-stone-200/80" />
          <div className="h-7 w-56 rounded-lg bg-stone-200" />
        </div>
        <div className="h-9 w-36 rounded-xl bg-stone-200/80" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-24 rounded-2xl border border-stone-200/70 bg-white/80" />
        <div className="h-24 rounded-2xl border border-stone-200/70 bg-white/80" />
        <div className="h-24 rounded-2xl border border-stone-200/70 bg-white/80" />
        <div className="h-24 rounded-2xl border border-stone-200/70 bg-white/80" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-64 rounded-2xl border border-stone-200/70 bg-white/80 lg:col-span-2" />
        <div className="h-64 rounded-2xl border border-stone-200/70 bg-white/80" />
      </div>
    </div>
  );
}
