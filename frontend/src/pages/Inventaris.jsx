import { useEffect, useState } from 'react';
import { api } from '../api';
import AlertBanner from '../components/AlertBanner';
const tabs = { ruangan: 'Ruangan', alat: 'Alat TU', kategori: 'Kategori' };
const fields = {
  ruangan: [['kodeRuangan','Kode ruangan'],['namaRuangan','Nama ruangan'],['kapasitas','Kapasitas','number'],['lokasi','Lokasi']],
  alat: [['kodeAlat','Kode alat'],['namaAlat','Nama alat'],['stokTotal','Stok total','number']],
  kategori: [['namaKategori','Nama kategori']]
};
const blank = type => ({ ...Object.fromEntries(fields[type].map(([k]) => [k, ''])), kategoriIds: [] });
const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
export default function Inventaris() {
  const [type, setType] = useState('ruangan');
  const [data, setData] = useState({ ruangan: [], alat: [], kategori: [] });
  const [form, setForm] = useState(blank('ruangan'));
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function load() {
    setLoading(true); setReady(false);
    try {
      const results = await Promise.all(Object.keys(tabs).map(async key => [key, (await api(`/${key}`)).data]));
      setData(Object.fromEntries(results)); setReady(true);
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  function reset(next = type) { setEditing(null); setForm(blank(next)); }
  function edit(row) { setEditing(row.id); setForm({ ...Object.fromEntries(fields[type].map(([k]) => [k, String(row[k])])), kategoriIds: (row.alatKategori || []).map(rel => rel.kategoriId) }); setError(''); setMessage(''); }
  async function save(e) {
    e.preventDefault(); if (saving || !ready) return;
    setSaving(true); setError(''); setMessage('');
    try {
      const payload = Object.fromEntries(fields[type].map(([key,,kind]) => [key, kind === 'number' ? Number(form[key]) : form[key]]));
      if (type === 'alat') payload.kategoriIds = form.kategoriIds;
      const res = await api(`/${type}${editing ? `/${editing}` : ''}`, { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      reset(); setMessage(res.message); await load();
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  }
  async function remove(row) {
    if (saving || !ready || !window.confirm('Hapus data ini? Data yang masih digunakan tidak dapat dihapus.')) return;
    setSaving(true); setError(''); setMessage('');
    try { const res = await api(`/${type}/${row.id}`, { method:'DELETE' }); if (editing === row.id) reset(); setMessage(res.message); await load(); }
    catch(e) { setError(e.message); } finally { setSaving(false); }
  }
  return <div className="space-y-5">
    <div><h1 className="text-2xl font-bold">Inventaris TU</h1><p className="text-sm text-slate-500">Kelola data master ruangan, alat, dan kategori.</p></div>
    <div className="flex flex-wrap gap-2">{Object.entries(tabs).map(([key,label]) => <button key={key} disabled={saving} type="button" onClick={() => { setType(key); reset(key); setError(''); setMessage(''); }} className={`rounded-lg px-4 py-2 text-sm font-semibold ${type === key ? 'bg-slate-800 text-white' : 'bg-white border'}`}>{label}</button>)}</div>
    <AlertBanner message={error} onClose={() => setError('')} /><AlertBanner type="success" message={message} onClose={() => setMessage('')} />
    {loading ? <p>Memuat inventaris...</p> : !ready ? <button className="underline" onClick={load}>Coba lagi</button> : <>
    <form onSubmit={save} className="rounded-xl border bg-white p-5 space-y-4">
      <h2 className="font-bold">{editing ? 'Edit' : 'Tambah'} {tabs[type]}</h2>
      <fieldset disabled={saving} className="space-y-4 disabled:opacity-50">
        <div className="grid sm:grid-cols-2 gap-4">{fields[type].map(([key,label,kind]) => <label key={key} className="text-sm space-y-1">{label}<input className={input} required type={kind || 'text'} min={kind === 'number' ? (key === 'stokTotal' ? 0 : 1) : undefined} step={kind === 'number' ? 1 : undefined} value={form[key]} onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))} /></label>)}</div>
        {type === 'alat' && <div><p className="text-sm font-semibold mb-2">Kategori (boleh lebih dari satu)</p><div className="flex flex-wrap gap-4">{data.kategori.map(cat => <label key={cat.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.kategoriIds.includes(cat.id)} onChange={e => setForm(prev => ({ ...prev, kategoriIds: e.target.checked ? [...prev.kategoriIds,cat.id] : prev.kategoriIds.filter(x => x !== cat.id) }))} />{cat.namaKategori}</label>)}</div><p className="text-xs text-slate-500 mt-2">Stok tersedia dihitung otomatis dari stok total dan jumlah yang dipinjam.</p></div>}
        <div className="flex gap-2"><button type="submit" className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white">{saving ? 'Menyimpan...' : 'Simpan'}</button>{editing && <button type="button" onClick={() => reset()} className="rounded-lg border px-4 py-2 text-sm">Batal</button>}</div>
      </fieldset>
    </form>
    <section className="rounded-xl border bg-white p-5 overflow-x-auto"><h2 className="font-bold mb-3">Daftar {tabs[type]}</h2>
      {!data[type].length ? <p className="text-sm text-slate-500">Belum ada data.</p> : <table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500">{fields[type].map(([key,label]) => <th className="p-2" key={key}>{label}</th>)}{type === 'alat' && <><th className="p-2">Tersedia</th><th className="p-2">Kategori</th></>}<th className="p-2">Aksi</th></tr></thead><tbody>{data[type].map(row => <tr className="border-b" key={row.id}>{fields[type].map(([key]) => <td key={key} className="p-2">{row[key]}</td>)}{type === 'alat' && <><td className="p-2">{row.stokTersedia}</td><td className="p-2">{row.alatKategori.map(rel => rel.kategori.namaKategori).join(', ') || '—'}</td></>}<td className="p-2 whitespace-nowrap"><button disabled={saving} className="text-sky-700 font-semibold mr-3" onClick={() => edit(row)}>Edit</button><button disabled={saving} className="text-rose-700 font-semibold" onClick={() => remove(row)}>Hapus</button></td></tr>)}</tbody></table>}
    </section></>}
  </div>;
}
