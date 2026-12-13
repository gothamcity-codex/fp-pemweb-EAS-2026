export default function Pagination({ page, totalPages, total, onPageChange }) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 text-sm text-slate-600">
      <div>
        Halaman <span className="font-semibold text-slate-900">{page}</span> dari{' '}
        <span className="font-semibold text-slate-900">{totalPages}</span> (Total{' '}
        <span className="font-semibold text-slate-900">{total}</span> pengajuan)
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
        >
          Sebelumnya
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}
