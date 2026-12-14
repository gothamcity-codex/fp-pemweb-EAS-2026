import { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import StatusBadge from '../components/StatusBadge';
import AlertBanner from '../components/AlertBanner';

export default function DetailPeminjaman() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [alasanTolak, setAlasanTolak] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api(`/peminjaman/${id}`);
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleUpdateStatus = async (newStatus) => {
    if (newStatus === 'DITOLAK' && !alasanTolak.trim()) {
      setError('Alasan penolakan wajib diisi sebelum menolak pengajuan.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const res = await api(`/peminjaman/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          alasanTolak: newStatus === 'DITOLAK' ? alasanTolak.trim() : undefined,
        }),
      });

      setSuccess(res.message || `Status berhasil diperbarui menjadi ${newStatus}.`);
      setShowRejectInput(false);
      setAlasanTolak('');
      await fetchDetail();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (submitting || !window.confirm('Hapus pengajuan ini?')) return;
    setSubmitting(true); setError(''); setSuccess('');
    try {
      await api(`/peminjaman/${id}`, { method: 'DELETE' });
      navigate('/peminjaman');
    } catch (err) { setError(err.message); } finally { setSubmitting(false); }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Memuat detail peminjaman...</div>;
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <AlertBanner type="error" message={error || 'Data tidak ditemukan.'} />
        <Link to="/peminjaman" className="text-slate-800 text-sm font-medium underline">
          &larr; Kembali ke Daftar Peminjaman
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/peminjaman" className="text-xs font-semibold text-slate-600 hover:underline">
          &larr; Kembali ke Daftar Peminjaman
        </Link>
        <div className="flex items-center gap-3 mt-1">
          <h1 className="text-2xl font-bold text-slate-900">{data.kodePeminjaman}</h1>
          <StatusBadge status={data.status} />
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />
      {data.status === 'DIAJUKAN' && (
        <div className="flex gap-3">
          {!submitting && <Link to={`/peminjaman/${id}/edit`} className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold">Edit Pengajuan</Link>}
          <button type="button" disabled={submitting} onClick={handleDelete} className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">Hapus Pengajuan</button>
        </div>
      )}

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Verifikasi Status Peminjaman
        </h2>

        {data.status === 'DIAJUKAN' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleUpdateStatus('DISETUJUI')}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? 'Memproses...' : 'Setujui Peminjaman'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowRejectInput((prev) => !prev)}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50"
              >
                Tolak Peminjaman
              </button>
            </div>

            {showRejectInput && (
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Tuliskan alasan penolakan..."
                  value={alasanTolak}
                  onChange={(e) => setAlasanTolak(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleUpdateStatus('DITOLAK')}
                  className="px-4 py-2 rounded-lg bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800"
                >
                  Konfirmasi Tolak
                </button>
              </div>
            )}
          </div>
        )}

        {data.status === 'DISETUJUI' && (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-sm text-slate-600">
              Peminjaman aktif. Klik tombol di samping saat ruangan selesai dipakai dan seluruh alat dikembalikan.
            </p>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleUpdateStatus('DIKEMBALIKAN')}
              className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? 'Memproses...' : 'Konfirmasi Pengembalian'}
            </button>
          </div>
        )}

        {(data.status === 'DIKEMBALIKAN' || data.status === 'DITOLAK') && (
          <p className="text-sm text-slate-500 italic">
            Pengajuan ini telah berstatus akhir ({data.status}) dan tidak dapat diubah lagi.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900 border-b pb-2">Informasi Pemohon</h2>
          <div className="text-sm space-y-2">
            <p><span className="text-slate-500">Nama:</span> <strong>{data.namaPeminjam}</strong></p>
            <p><span className="text-slate-500">NRP / NIP:</span> {data.nrpNip}</p>
            <p><span className="text-slate-500">Tanggal Pinjam:</span> {new Date(data.tanggalPinjam).toLocaleDateString('id-ID')}</p>
            <p><span className="text-slate-500">Jam:</span> {data.jamMulai} - {data.jamSelesai}</p>
            <p><span className="text-slate-500">Keperluan:</span> {data.keperluan}</p>
            {data.alasanTolak && (
              <p className="text-rose-700 bg-rose-50 p-2 rounded">
                <strong>Alasan Ditolak:</strong> {data.alasanTolak}
              </p>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900 border-b pb-2">Ruangan & Inventaris Alat</h2>
          {data.ruangan ? (
            <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 text-sm">
              <div className="font-semibold text-slate-900">
                {data.ruangan.kodeRuangan} — {data.ruangan.namaRuangan}
              </div>
              <div className="text-xs text-slate-600">
                Lokasi: {data.ruangan.lokasi} | Kapasitas: {data.ruangan.kapasitas} orang
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Tidak meminjam ruangan.</p>
          )}

          {data.detailPeminjaman && data.detailPeminjaman.length > 0 ? (
            <table className="w-full text-left text-sm mt-2">
              <thead>
                <tr className="border-b text-xs text-slate-500">
                  <th className="py-2">Nama Alat</th>
                  <th className="py-2 text-center">Jumlah</th>
                  <th className="py-2 text-right">Stok Tersedia</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.detailPeminjaman.map((det) => (
                  <tr key={det.id}>
                    <td className="py-2 font-medium">{det.alat?.namaAlat}</td>
                    <td className="py-2 text-center font-semibold">{det.jumlah}</td>
                    <td className="py-2 text-right text-slate-500">{det.alat?.stokTersedia}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-slate-500">Tidak meminjam alat inventaris.</p>
          )}
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="font-bold text-slate-900 border-b pb-2">Riwayat Log Aktivitas</h2>
        {data.logAktivitas && data.logAktivitas.length > 0 ? (
          <ul className="space-y-3 text-sm">
            {data.logAktivitas.map((log) => (
              <li key={log.id} className="flex items-start justify-between border-b border-slate-100 pb-2">
                <div>
                  <span className="font-semibold text-slate-800">{log.aksi}</span>{' '}
                  <span className="text-xs text-slate-500">
                    ({log.statusLama || '-'} &rarr; {log.statusBaru})
                  </span>
                  <p className="text-xs text-slate-600 mt-0.5">{log.keterangan}</p>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(log.createdAt).toLocaleString('id-ID')}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Belum ada riwayat log.</p>
        )}
      </div>
    </div>
  );
}
