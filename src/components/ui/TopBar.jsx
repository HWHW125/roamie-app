import { ChevronLeft } from "lucide-react";

export function TopBar({ title, onBack, action }) {
  return (
    <header className="flex items-center justify-between gap-3 pt-2">
      <button
        type="button"
        onClick={onBack}
        className="grid size-11 place-items-center rounded-full bg-white text-ink shadow-sm transition-all duration-300 active:scale-95"
        aria-label="Back"
      >
        <ChevronLeft size={22} />
      </button>
      <h1 className="min-w-0 flex-1 truncate text-center font-display text-2xl font-bold text-ink">
        {title}
      </h1>
      <div className="flex min-w-11 justify-end">{action || <div className="size-11" />}</div>
    </header>
  );
}
