import { useEffect, useState } from 'react';
import { api } from '../api';
import StatCard from '../components/StatCard';

const statusColors = {
  DIAJUKAN: 'text-amber-700',
  DISETUJUI: 'text-green-700',
  DITOLAK: 'text-red-700',
  DIKEMBALIKAN: 'text-blue-700'
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: [], jenis: [] });
  const [status, setStatus] = useState('');
  const [jenis, setJenis] = useState('');
  const [updated, setUpdated] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    let busy = false;
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (jenis) params.set('jenisPeminjaman', jenis);

    async function load() {
      if (busy) return;
      busy = true;
      try {
        const result = await api(`/dashboard?${params.toString()}`, { signal: controller.signal });
        if (active) {
          setData(result.data);
          setFilters(result.filters);
          setUpdated(new Date());
          setError('');
        }
      } catch (err) {
        if (active && err.name !== 'AbortError') setError(err.message);
      } finally {
        busy = false;
        if (active) setLoading(false);
      }
    }

    setData(null);
    setUpdated(null);
    setError('');
    setLoading(true);
    load();
    const interval = setInterval(load, 5000);
    return () => {
      active = false;
      controller.abort();
      clearInterval(interval);
    };
  }, [status, jenis, refresh]);

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard Peminjaman</h1>
          <p className="mt-1 text-sm text-slate-600">Ringkasan peminjaman ruangan dan inventaris TU.</p>
        </div>
        <button onClick={() => setRefresh(n => n + 1)} className="rounded bg-slate-800 px-4 py-2 text-sm text-white hover:bg-slate-700">Muat ulang</button>
      </div>
      <div className="mb-5 flex flex-wrap gap-4 rounded-lg border bg-white p-4">
        <label className="flex flex-col gap-1 text-sm">Status
          <select value={status} onChange={e => setStatus(e.target.value)} className="rounded border border-slate-300 px-3 py-2">
            <option value="">Semua status</option>
            {filters.status.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">Jenis peminjaman
          <select value={jenis} onChange={e => setJenis(e.target.value)} className="rounded border border-slate-300 px-3 py-2">
            <option value="">Semua jenis</option>
            {filters.jenis.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {loading && <p className="rounded border bg-white p-4">Memuat data...</p>}
      {error && <p role="alert" className="mb-4 rounded border border-red-200 bg-red-50 p-4 text-red-800">{error}{data && ' (Data terakhir ditampilkan.)'}</p>}
      {data && !loading && <>
        {data.total === 0 && <p className="mb-4 rounded border bg-white p-4">Tidak ada peminjaman yang sesuai filter.</p>}
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Total pengajuan" value={data.total} />
          {filters.status.map(({ value, label }) => <StatCard key={value} label={label} value={data.perStatus[value]} color={statusColors[value]} />)}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-semibold">Jenis peminjaman</h2>
          <table className="w-full text-left text-sm">
            <thead className="border-b text-slate-600"><tr><th className="py-2">Jenis</th><th className="py-2 text-right">Jumlah</th></tr></thead>
            <tbody>
              {filters.jenis.map(({ value, label }) => (
                <tr className="border-b last:border-0" key={value}><td className="py-3">{label}</td><td className="py-3 text-right font-semibold">{data.perJenis[value]}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </>}
      <p className="mt-5 text-xs text-slate-500">Pembaruan otomatis setiap 5 detik.{updated && ` Terakhir: ${updated.toLocaleTimeString('id-ID')}.`}</p>
    </section>
  );
}
