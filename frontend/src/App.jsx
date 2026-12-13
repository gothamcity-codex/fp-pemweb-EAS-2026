import { Link, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import DaftarPeminjaman from './pages/DaftarPeminjaman';
import DetailPeminjaman from './pages/DetailPeminjaman';

export default function App() {
  return (
    <>
      <header className="bg-slate-800 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div>
            <Link to="/" className="text-xl font-bold">SIM-TU</Link>
            <p className="text-sm text-slate-300">Sistem Peminjaman Departemen</p>
          </div>
          <nav className="flex flex-wrap gap-5 text-sm">
            <Link to="/" className="font-semibold hover:text-slate-200">Dashboard</Link>
            <Link to="/peminjaman" className="font-semibold hover:text-slate-200">Peminjaman</Link>
            <span className="text-slate-400">Inventaris</span>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-7">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/peminjaman" element={<DaftarPeminjaman />} />
          <Route path="/peminjaman/:id" element={<DetailPeminjaman />} />
          <Route
            path="/peminjaman/baru"
            element={<div className="rounded-xl border bg-white p-6">Halaman Form Peminjaman (Tugas Anggota 3)</div>}
          />
          <Route
            path="*"
            element={<div>Halaman tidak ditemukan. <Link className="underline" to="/">Kembali ke dashboard</Link></div>}
          />
        </Routes>
      </main>
    </>
  );
}
