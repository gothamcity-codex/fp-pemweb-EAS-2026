export default function StatusBadge({ status }) {
  const styles = {
    DIAJUKAN: 'bg-amber-100 text-amber-800 border-amber-300',
    DISETUJUI: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    DIKEMBALIKAN: 'bg-sky-100 text-sky-800 border-sky-300',
    DITOLAK: 'bg-rose-100 text-rose-800 border-rose-300',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-300'
      }`}
    >
      {status}
    </span>
  );
}
