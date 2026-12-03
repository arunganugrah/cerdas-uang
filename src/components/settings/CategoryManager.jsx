import { useState } from 'react'
import { Plus, Edit3, Trash2, X, ArrowRightLeft, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { useStore } from '../../stores/useStore'

const EMPTY = { name: '', icon: '📁', type: 'expense', parentId: '', color: '#10b981' }

export default function CategoryManager() {
  const { categories, transactions, addCategory, updateCategory, deleteCategory, moveCategory } = useStore()
  const [moveFrom, setMoveFrom] = useState(null)
  const [moveTo, setMoveTo] = useState('')
  const [form, setForm] = useState(null)
  const [editId, setEditId] = useState(null)

  const isCustom = (c) => String(c.id).startsWith('cat_')
  const visible = categories.filter(c => !c.deleted)
  const list = visible.filter(c => !c.parentId).flatMap(p => [p, ...visible.filter(c => c.parentId === p.id)])
  const lockStruct = !!editId && !String(editId).startsWith('cat_')
const parents = categories.filter(c => !c.parentId && !c.deleted && c.type === form?.type)

  const close = () => { setForm(null); setEditId(null) }

  const save = async () => {
    if (!form.name.trim()) return toast.error('Nama wajib diisi')
    const data = { ...form, name: form.name.trim(), parentId: form.parentId || null }
    if (editId) await updateCategory(editId, data)
    else await addCategory(data)
    toast.success('Kategori disimpan')
    close()
  }

  const remove = async (c) => {
    if (!confirm(`Hapus kategori "${c.name}"${c.parentId ? '' : ' beserta sub-kategorinya'}?`)) return
    try { await deleteCategory(c.id); toast.success('Kategori dihapus') }
    catch (e) { toast.error(e.message) }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <div className="text-cu-muted text-xs font-medium uppercase tracking-wider">Kategori</div>
        <button onClick={() => { setEditId(null); setForm(EMPTY) }} className="text-emerald-400 text-xs flex items-center gap-1"><Plus size={13} /> Tambah</button>
      </div>
      <div className="card divide-y divide-cu-border/50">
        {list.map(c => (
          <div key={c.id} className={`flex items-center gap-3 px-4 py-3 ${c.parentId ? 'pl-10' : ''}${c.hidden ? 'opacity-40' : ''}`}>
            <span className="text-xl">{c.icon}</span>
            <div className="flex-1 min-w-0">
              <div className="text-cu-text text-sm truncate">{c.name}</div>
              <div className="text-cu-muted text-xs">{c.type === 'expense' ? 'Keluar' : c.type === 'income' ? 'Masuk' : 'Alokasi'}{c.parentId ? ' · sub-kategori' : ''}</div>
            </div>
            <button onClick={() => { setEditId(c.id); setForm({ ...EMPTY, ...c, parentId: c.parentId || '' }) }} className="p-2 text-cu-muted hover:text-emerald-500"><Edit3 size={15} /></button>
            <button onClick={() => { setMoveFrom(c); setMoveTo('') }} className="p-2 text-cu-muted hover:text-blue-500" title="Pindahkan transaksi"><ArrowRightLeft size={15} /></button>
            <button onClick={() => updateCategory(c.id, { hidden: !c.hidden })} className="p-2 text-cu-muted hover:text-amber-500" title={c.hidden ? 'Tampilkan' : 'Sembunyikan'}>{c.hidden ? <Eye size={15} /> : <EyeOff size={15} />}</button>
            <button onClick={() => remove(c)} className="p-2 text-cu-muted hover:text-rose-500"><Trash2 size={15} /></button>
          </div>
        ))}
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={close} />
          <div className="relative w-full max-w-lg bg-cu-surface rounded-t-3xl border border-cu-border p-6 animate-slide-up space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-cu-text text-lg">{editId ? 'Edit' : 'Tambah'} Kategori</h3>
              <button onClick={close}><X size={18} className="text-cu-muted" /></button>
            </div>
            <input className="input-field" placeholder="Nama kategori" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            <div className="flex gap-2">
              <input className="input-field w-20 text-center" value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))} />
              <input type="color" className="h-12 w-16 rounded-xl bg-transparent" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} />
              <select disabled={lockStruct} className="input-field" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value, parentId: '' }))}>
                <option value="expense">Keluar</option>
                <option value="income">Masuk</option>
                <option value="saving">Alokasi</option>
              </select>
            </div>
            <select disabled={lockStruct} className="input-field" value={form.parentId} onChange={e => setForm(f => ({ ...f, parentId: e.target.value }))}>
              <option value="">Kategori utama (tanpa induk)</option>
              {parents.filter(p => p.id !== editId).map(p => <option key={p.id} value={p.id}>{p.icon} {p.name}</option>)}
            </select>
            <div className="flex gap-3">
              <button onClick={close} className="btn-secondary flex-1">Batal</button>
              <button onClick={save} className="btn-primary flex-1">Simpan</button>
            </div>
          </div>
        </div>
      )}
      {moveFrom && (() => {
        const ids = [moveFrom.id, ...categories.filter(c => c.parentId === moveFrom.id).map(c => c.id)]
        const count = transactions.filter(t => ids.includes(t.categoryId)).length
        const isInc = moveFrom.type === 'income'
        const targets = categories.filter(c => !ids.includes(c.id) && !c.hidden && (isInc ? c.type === 'income' : c.type !== 'income'))
        return (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <div className="absolute inset-0 bg-black/60" onClick={() => setMoveFrom(null)} />
            <div className="relative w-full max-w-lg bg-cu-surface rounded-t-3xl border border-cu-border p-6 animate-slide-up space-y-4">
              <h3 className="font-semibold text-cu-text text-lg">Pindahkan Transaksi</h3>
              <p className="text-cu-subtext text-sm">{count} transaksi dari <b className="text-cu-text">{moveFrom.icon} {moveFrom.name}</b> (termasuk sub-kategorinya) akan dipindah ke:</p>
              <select className="input-field" value={moveTo} onChange={e => setMoveTo(e.target.value)}>
                <option value="">Pilih kategori tujuan...</option>
                {targets.map(c => <option key={c.id} value={c.id}>{c.parentId ? '— ' : ''}{c.icon} {c.name}</option>)}
              </select>
              <div className="flex gap-3">
                <button onClick={() => setMoveFrom(null)} className="btn-secondary flex-1">Batal</button>
                <button disabled={!moveTo} onClick={async () => { try { const n = await moveCategory(moveFrom.id, moveTo); toast.success(`${n} transaksi dipindahkan`) } catch (e) { toast.error('Gagal memindahkan: ' + e.message) } setMoveFrom(null) }} className="btn-primary flex-1 disabled:opacity-50">Pindahkan</button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}