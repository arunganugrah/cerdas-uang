import { useState } from 'react'
import { X, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { useStore } from '../../stores/useStore'
import CategoryPicker from './CategoryPicker'

export default function EditTransactionModal({ txn, onClose }) {
  const { editTransaction, categories } = useStore()
  const [note, setNote] = useState(txn.note || '')
  const [amount, setAmount] = useState(String(txn.amount))
  const [categoryId, setCategoryId] = useState(txn.categoryId || null)
  const [showPicker, setShowPicker] = useState(false)
  const cat = categories.find(c => c.id === categoryId)

  const save = async () => {
    const value = Number(amount)
    if (!value || value <= 0) return toast.error('Jumlah tidak valid')
    await editTransaction(txn.id, { note: note.trim(), amount: value, categoryId })
    toast.success('Transaksi diperbarui')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-cu-surface rounded-t-3xl border border-cu-border p-6 animate-slide-up space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-cu-text text-lg">Edit Transaksi</h3>
          <button onClick={onClose}><X size={18} className="text-cu-muted" /></button>
        </div>
        <div>
          <label className="text-cu-subtext text-xs mb-1 block">Nama / Catatan</label>
          <input className="input-field" value={note} onChange={e => setNote(e.target.value)} />
        </div>
        <div>
          <label className="text-cu-subtext text-xs mb-1 block">Jumlah (Rp)</label>
          <input type="number" className="input-field" value={amount} onChange={e => setAmount(e.target.value)} />
        </div>
        {txn.type !== 'transfer' && (
          <button onClick={() => setShowPicker(true)} className="w-full flex items-center gap-3 card p-3">
            <span className="text-2xl">{cat?.icon || '📂'}</span>
            <div className="flex-1 text-left">
              <div className="text-cu-subtext text-xs">Kategori</div>
              <div className="text-cu-text text-sm font-medium">{cat?.name || 'Pilih kategori'}</div>
            </div>
            <ChevronDown size={16} className="text-cu-muted" />
          </button>
        )}
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Batal</button>
          <button onClick={save} className="btn-primary flex-1">Simpan</button>
        </div>
      </div>
      {showPicker && (
        <CategoryPicker type={txn.type} selected={categoryId}
          onSelect={id => { setCategoryId(id); setShowPicker(false) }}
          onClose={() => setShowPicker(false)} />
      )}
    </div>
  )
}