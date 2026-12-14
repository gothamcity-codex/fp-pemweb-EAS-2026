import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import AlertBanner from '../components/AlertBanner';

const field = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
const blank = { namaPeminjam: '', nrpNip: '', keperluan: '', tanggalPinjam: '', jamMulai: '', jamSelesai: '', ruanganId: '' };
export default function FormPeminjaman() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [items, setItems] = useState([]);
  const [ruangan, setRuangan] = useState([]);
  const [alat, setAlat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true); setReady(false); setError('');
    setForm(blank); setItems([]);
    Promise.all([api('/ruangan'), api('/alat'), id ? api(`/peminjaman/${id}`) : Promise.resolve(null)])
      .then(([r, a, p]) => {
        if (!active) return;
        setRuangan(r.data); setAlat(a.data);
        if (p) {
          if (p.data.status !== 'DIAJUKAN') throw new Error('Hanya pengajuan DIAJUKAN yang dapat diedit.');
          setForm({ ...Object.fromEntries(Object.keys(blank).map(key => [key, p.data[key] ?? ''])), tanggalPinjam: p.data.tanggalPinjam.slice(0, 10), ruanganId: String(p.data.ruanganId ?? '') });
          setItems(p.data.detailPeminjaman.map(item => ({ key: crypto.randomUUID(), alatId: String(item.alatId), jumlah: String(item.jumlah) })));
        }
        setReady(true);
      }).catch(e => active && setError(e.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);
  const change = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  const changeItem = (key, name, value) => setItems(prev => prev.map(item => item.key === key ? { ...item, [name]: value } : item));
  async function submit(e) {
    e.preventDefault();
    if (saving || !ready) return;
    setError('');
    if (!form.ruanganId && !items.length) return setError('Pilih minimal satu ruangan atau alat.');
    if (form.jamMulai >= form.jamSelesai) return setError('Jam selesai harus setelah jam mulai.');
    if (new Set(items.map(item => item.alatId)).size !== items.length) return setError('Alat tidak boleh dipilih dua kali.');
    if (items.some(item => !item.alatId || !Number.isInteger(Number(item.jumlah)) || Number(item.jumlah) < 1)) return setError('Pilih alat dan masukkan jumlah yang valid.');
    setSaving(true);
    try {
      const result = await api(id ? `/peminjaman/${id}` : '/peminjaman', { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, ruanganId: form.ruanganId ? Number(form.ruanganId) : null, detailPeminjaman: items.map(item => ({ alatId: Number(item.alatId), jumlah: Number(item.jumlah) })) }) });
      navigate(`/peminjaman/${result.data.id}`);
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  }
  return <div className="space-y-5">
    <Link to={id ? `/peminjaman/${id}` : '/peminjaman'} className="text-sm font-semibold text-slate-600 hover:underline">← Kembali</Link>
    <h1 className="text-2xl font-bold text-slate-900">{id ? 'Edit Pengajuan' : 'Pengajuan Peminjaman Baru'}</h1>
    <AlertBanner message={error} onClose={() => setError('')} />
    {loading ? <p>Memuat data...</p> : !ready ? <p>Formulir belum dapat digunakan. Muat ulang halaman.</p> : <form onSubmit={submit} className="space-y-5">
      <fieldset disabled={saving} className="space-y-5 disabled:opacity-60">
      <section className="rounded-xl border bg-white p-5 space-y-4">
        <h2 className="font-bold">Informasi Pemohon</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[[ 'namaPeminjam','Nama peminjam','text'], ['nrpNip','NRP / NIP','text'], ['tanggalPinjam','Tanggal pinjam','date'], ['jamMulai','Jam mulai (WIB)','time'], ['jamSelesai','Jam selesai (WIB)','time']].map(([key,label,type]) => <label key={key} className="space-y-1 text-sm font-medium"><span>{label}</span><input className={field} type={type} required value={form[key]} onChange={e => change(key,e.target.value)} /></label>)}
        </div>
        <label className="block space-y-1 text-sm font-medium">Keperluan<textarea required className={field} rows="3" value={form.keperluan} onChange={e => change('keperluan', e.target.value)} /></label>
      </section>
      <section className="rounded-xl border bg-white p-5 space-y-4">
        <h2 className="font-bold">Ruangan & Alat</h2>
        <p className="text-sm text-slate-500">Pilih ruangan, alat, atau keduanya. Stok dan jadwal diperiksa saat persetujuan.</p>
        <label className="block space-y-1 text-sm font-medium">Ruangan<select className={field} value={form.ruanganId} onChange={e => change('ruanganId',e.target.value)}><option value="">Tidak meminjam ruangan</option>{ruangan.map(r => <option key={r.id} value={r.id}>{r.namaRuangan} — {r.lokasi} ({r.kapasitas} orang)</option>)}</select></label>
        {items.map((item,i) => <div key={item.key} className="grid gap-2 sm:grid-cols-[1fr_120px_auto] items-end">
          <label className="text-sm space-y-1">Alat {i+1}<select required className={field} value={item.alatId} onChange={e => changeItem(item.key,'alatId',e.target.value)}><option value="">Pilih alat</option>{alat.map(a => <option key={a.id} value={a.id} disabled={items.some(other => other.key !== item.key && other.alatId === String(a.id))}>{a.namaAlat} (tersedia {a.stokTersedia})</option>)}</select></label>
          <label className="text-sm space-y-1">Jumlah<input required type="number" min="1" step="1" className={field} value={item.jumlah} onChange={e => changeItem(item.key,'jumlah',e.target.value)} /></label>
          <button type="button" className="rounded-lg border border-rose-300 px-3 py-2 text-sm text-rose-700" onClick={() => setItems(prev => prev.filter(row => row.key !== item.key))}>Hapus</button>
        </div>)}
        <button type="button" className="rounded-lg border px-4 py-2 text-sm font-semibold" onClick={() => setItems(prev => [...prev,{ key: crypto.randomUUID(), alatId:'', jumlah:'1' }])}>+ Tambah Alat</button>
      </section>
      <button type="submit" className="rounded-lg bg-slate-800 px-5 py-2 text-white font-semibold">{saving ? 'Menyimpan...' : id ? 'Simpan Perubahan' : 'Ajukan Peminjaman'}</button>
      </fieldset>
    </form>}
  </div>;
}
