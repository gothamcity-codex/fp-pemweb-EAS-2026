import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import AlertBanner from '../components/AlertBanner';

export default function DaftarPeminjaman() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 5, totalPages: 1 });
  const [kategoris, setKategoris] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [jenisPeminjaman, setJenisPeminjaman] = useState('');
  const [kategoriId, setKategoriId] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/kategori')
      .then((res) => setKategoris(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function loadData() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '5',
          sortBy,
          order,
        });
        if (search) params.append('search', search);
        if (status) params.append('status', status);
        if (jenisPeminjaman) params.append('jenisPeminjaman', jenisPeminjaman);
        if (kategoriId) params.append('kategoriId', kategoriId);

        const res = await api(`/peminjaman?${params.toString()}`);
        if (!active) return;
        setItems(res.data || []);
        setMeta(res.meta || { total: 0, page: 1, limit: 5, totalPages: 1 });
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [search, status, jenisPeminjaman, kategoriId, sortBy, order, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleReset = () => {
    setSearchInput('');
    setSearch('');
    setStatus('');
    setJenisPeminjaman('');
    setKategoriId('');
    setSortBy('createdAt');
    setOrder('desc');
    setPage(1);
  };

  const getJenisLabel = (item) => {
    const hasRuangan = Boolean(item.ruanganId);
    const hasAlat = item.detailPeminjaman && item.detailPeminjaman.length > 0;
    if (hasRuangan && hasAlat) return 'Ruangan & Alat';
    if (hasRuangan) return 'Ruangan Saja';
    return 'Alat Saja';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Daftar Peminjaman TU</h1>
          <p className="text-sm text-slate-600">
            Cari, filter, dan buka detail pengajuan peminjaman ruangan serta alat inventaris.
          </p>
        </div>
        <Link
          to="/peminjaman/baru"
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-semibold hover:bg-slate-700 transition"
        >
          + Ajukan Peminjaman
        </Link>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            placeholder="Cari kode peminjaman, nama peminjam, NRP/NIP, atau keperluan..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-medium hover:bg-slate-700"
          >
            Cari
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Reset
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="">Semua Status</option>
            <option value="DIAJUKAN">DIAJUKAN</option>
            <option value="DISETUJUI">DISETUJUI</option>
            <option value="DIKEMBALIKAN">DIKEMBALIKAN</option>
            <option value="DITOLAK">DITOLAK</option>
          </select>

          <select
            value={jenisPeminjaman}
            onChange={(e) => {
              setJenisPeminjaman(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="">Semua Jenis Pinjaman</option>
            <option value="ruangan">Ruangan saja</option>
            <option value="alat">Alat saja</option>
            <option value="keduanya">Ruangan dan alat</option>
          </select>

          <select
            value={kategoriId}
            onChange={(e) => {
              setKategoriId(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="">Semua Kategori Alat</option>
            {kategoris.map((kat) => (
              <option key={kat.id} value={kat.id}>
                {kat.namaKategori}
              </option>
            ))}
          </select>

          <select
            value={`${sortBy}-${order}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split('-');
              setSortBy(field);
              setOrder(dir);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="createdAt-desc">Urutkan: Terbaru Dibuat</option>
            <option value="createdAt-asc">Urutkan: Terlama Dibuat</option>
            <option value="tanggalPinjam-asc">Tanggal Pinjam (Terdekat)</option>
            <option value="tanggalPinjam-desc">Tanggal Pinjam (Terjauh)</option>
            <option value="namaPeminjam-asc">Nama Peminjam (A - Z)</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            Memuat data peminjaman...
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-slate-700 font-semibold">Data peminjaman tidak ditemukan</p>
            <p className="text-sm text-slate-500">
              Coba ubah kata kunci pencarian atau reset filter yang aktif.
            </p>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase text-xs">
                    <th className="py-3 px-3">Kode</th>
                    <th className="py-3 px-3">Peminjam</th>
                    <th className="py-3 px-3">Jenis & Rincian</th>
                    <th className="py-3 px-3">Jadwal</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-3 font-mono font-semibold text-slate-800">
                        {item.kodePeminjaman}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-slate-900">{item.namaPeminjam}</div>
                        <div className="text-xs text-slate-500">{item.nrpNip}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="inline-block px-2 py-0.5 mb-1 text-xs font-medium rounded bg-slate-100 text-slate-700">
                          {getJenisLabel(item)}
                        </span>
                        <div className="text-xs text-slate-600">
                          {item.ruangan ? `Ruang: ${item.ruangan.namaRuangan}` : ''}
                          {item.ruangan && item.detailPeminjaman?.length > 0 ? ' • ' : ''}
                          {item.detailPeminjaman?.length > 0
                            ? `${item.detailPeminjaman.length} jenis alat`
                            : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">
                        <div>{new Date(item.tanggalPinjam).toLocaleDateString('id-ID')}</div>
                        <div className="text-xs text-slate-500">
                          {item.jamMulai} - {item.jamSelesai}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <Link
                          to={`/peminjaman/${item.id}`}
                          className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 font-medium text-xs"
                        >
                          Detail
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              onPageChange={(newPage) => setPage(newPage)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
