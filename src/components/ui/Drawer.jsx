import { useEffect } from "react";
import { X } from "lucide-react";

/**
 * Accessible slide-over workspace drawer matching MediCore clinical surfaces.
 */
function Drawer({ isOpen, onClose, title, subtitle, children, footer, widthClass = "max-w-xl" }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={title || "Panel"}>
      <div className="fixed inset-0 bg-navy-950/60 transition-opacity" onClick={onClose} />
      <aside className={`relative z-10 flex h-full w-full ${widthClass} flex-col border-l border-slate-200 bg-white shadow-elevated`}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            {title && <h2 className="truncate text-lg font-bold text-slate-950">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs font-medium text-slate-600">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-control p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">{footer}</div>}
      </aside>
    </div>
  );
}

export default Drawer;
