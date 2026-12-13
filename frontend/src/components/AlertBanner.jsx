export default function AlertBanner({ type = 'error', message, onClose }) {
  if (!message) return null;

  const isError = type === 'error';
  return (
    <div
      className={`flex items-center justify-between p-4 rounded-lg border text-sm ${
        isError
          ? 'bg-rose-50 border-rose-300 text-rose-800'
          : 'bg-emerald-50 border-emerald-300 text-emerald-800'
      }`}
    >
      <span className="font-medium">{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="ml-4 text-xs font-bold uppercase tracking-wider opacity-75 hover:opacity-100"
        >
          Tutup
        </button>
      )}
    </div>
  );
}
