const test = require('node:test');
const assert = require('node:assert/strict');
const { pinjamInput, masterInput, registerMaster, registerPeminjaman } = require('../lib/anggota3');
const { filterPeminjaman } = require('../lib/filter');
const valid = { namaPeminjam:'Uji', nrpNip:'5026000000', keperluan:'Presentasi', tanggalPinjam:'2026-12-20', jamMulai:'08:00', jamSelesai:'10:00', ruanganId:1, detailPeminjaman:[{alatId:2,jumlah:1}] };
test('form menerima ruangan saja, alat saja, dan keduanya', () => {
  assert.equal(pinjamInput(valid).items.length,1);
  assert.equal(pinjamInput({...valid,ruanganId:null}).data.ruanganId,null);
  assert.equal(pinjamInput({...valid,detailPeminjaman:[]}).items.length,0);
  assert.equal(pinjamInput(valid).data.tanggalPinjam.toISOString(),'2026-12-20T00:00:00.000Z');
});
test('form menolak tanggal, jam, pilihan, jumlah dan duplikasi yang tidak valid', () => {
  for(const patch of [{tanggalPinjam:'2026-02-30'},{jamSelesai:'07:00'},{jamMulai:'25:00'},{ruanganId:null,detailPeminjaman:[]},{detailPeminjaman:[{alatId:1,jumlah:0}]},{detailPeminjaman:[{alatId:2,jumlah:1},{alatId:2,jumlah:2}]},{namaPeminjam:' '}]) assert.throws(()=>pinjamInput({...valid,...patch}),{statusCode:400});
});
test('status, kode dan stok bebas tidak diterima dari payload', () => {
  assert.equal(pinjamInput({...valid,status:'DISETUJUI',kodePeminjaman:'X'}).data.status,undefined);
  const result=masterInput('alat',{kodeAlat:'A',namaAlat:'Alat',stokTotal:3,stokTersedia:99,kategoriIds:[1,2,1]});
  assert.deepEqual(result.kategoriIds,[1,2]); assert.equal(result.data.stokTersedia,undefined);
  assert.throws(()=>masterInput('ruangan',{kodeRuangan:'A',namaRuangan:'A',kapasitas:0,lokasi:'A'}),{statusCode:400});
});
test('search NRP/NIP tersedia pada filter bersama daftar dan dashboard',()=>assert.ok(filterPeminjaman({search:'5026'}).OR.some(x=>x.nrpNip?.contains==='5026')));
function routerMock(){const routes={};const router={};for(const method of ['post','put','delete'])router[method]=(path,fn)=>{routes[`${method} ${path}`]=fn;};return {routes,router};}
async function invoke(fn,req){const result={};const res={status(n){result.status=n;return this;},json(body){result.body=body;return this;}};await fn(req,res,e=>{result.error=e;});return result;}
test('POST membentuk pengajuan DIAJUKAN dengan kode unik dan log AJUKAN',async()=>{
 const {routes,router}=routerMock();const records=[];const tx={ruangan:{findUnique:async()=>({id:1})},alat:{count:async()=>1},peminjaman:{create:async({data})=>{records.push(data);return {id:records.length,...data};}}};
 registerPeminjaman(router,{$transaction:async(fn,opts)=>{assert.equal(opts.isolationLevel,'Serializable');return fn(tx);}});
 for(let i=0;i<2;i++){const r=await invoke(routes['post /'],{body:valid});assert.equal(r.status,201);}
 assert.notEqual(records[0].kodePeminjaman,records[1].kodePeminjaman);assert.equal(records[0].status,'DIAJUKAN');assert.equal(records[0].logAktivitas.create.aksi,'AJUKAN');
});
test('edit dan hapus pengajuan disetujui ditolak',async()=>{
 const {routes,router}=routerMock();const tx={peminjaman:{findUnique:async()=>({status:'DISETUJUI'})}};
 registerPeminjaman(router,{$transaction:fn=>fn(tx)});
 for(const method of ['put','delete']){const r=await invoke(routes[`${method} /:id`],{params:{id:'1'},body:valid});assert.equal(r.error.statusCode,409);}
});
test('perubahan stok mempertahankan jumlah yang sedang dipinjam',async()=>{
 const {routes,router}=routerMock();let updated;const tx={alat:{findUnique:async()=>({stokTotal:5,stokTersedia:2}),update:async({data})=>{updated=data;return data;}},alatKategori:{deleteMany:async()=>{}},kategori:{count:async()=>0}};
 registerMaster(router,{$transaction:fn=>fn(tx)});
 const body={kodeAlat:'A',namaAlat:'Alat',stokTotal:7,kategoriIds:[]};
 const ok=await invoke(routes['put /alat/:id'],{params:{id:'1'},body});assert.equal(ok.status,200);assert.equal(updated.stokTersedia,4);
 const fail=await invoke(routes['put /alat/:id'],{params:{id:'1'},body:{...body,stokTotal:2}});assert.equal(fail.error.statusCode,409);
});
