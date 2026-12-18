import Button from "./Button";

/**
 * Server-side pagination bar matching clinical surface contrast requirements.
 */
function Pagination({ page = 1, pages = 1, total = null, onPageChange, className = "" }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safePages = Math.max(1, Number(pages) || 1);

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-card border border-slate-200 bg-white px-4 py-3 ${className}`}>
      <p className="text-xs font-semibold text-slate-700">
        Page {safePage} of {safePages}
        {total != null ? ` · ${Number(total).toLocaleString()} record(s)` : ""}
      </p>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={safePage <= 1}
          onClick={() => onPageChange?.(safePage - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={safePage >= safePages}
          onClick={() => onPageChange?.(safePage + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export default Pagination;
