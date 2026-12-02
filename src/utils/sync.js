import { db } from '../firebase'
import { collection, doc, setDoc, deleteDoc, getDocs, onSnapshot, query, where, orderBy, writeBatch, serverTimestamp } from 'firebase/firestore'
import localDB from '../db'

const COLLECTIONS = ['transactions', 'accounts', 'categories', 'budgets', 'goals', 'goalDeposits', 'templates', 'tags', 'settings']

// ============================================================
// QUEUE OFFLINE OPERATIONS
// ============================================================
export async function queueSync(collectionName, docId, action, data) {
  await localDB.syncQueue.add({
    collection: collectionName,
    docId,
    action, // 'set' | 'delete'
    data,
    createdAt: Date.now()
  })
}

// ============================================================
// PROCESS SYNC QUEUE (call when online)
// ============================================================
export async function processSyncQueue(userId) {
  if (!navigator.onLine) return { synced: 0, failed: 0 }

  const queue = await localDB.syncQueue.toArray()
  if (queue.length === 0) return { synced: 0, failed: 0 }

  const batch = writeBatch(db)
  const processedIds = []
  let failed = 0

  for (const item of queue) {
    try {
      const ref = doc(db, `users/${userId}/${item.collection}`, item.docId)
      if (item.action === 'delete') {
        batch.delete(ref)
      } else {
        batch.set(ref, { ...item.data, syncedAt: serverTimestamp() }, { merge: true })
      }
      processedIds.push(item.id)
    } catch (e) {
      failed++
    }
  }

  try {
    await batch.commit()
    await localDB.syncQueue.bulkDelete(processedIds)
    // Mark local records as synced
    await localDB.transactions.filter(t => t.synced === false).modify({ synced: true })
    await localDB.accounts.filter(a => a.synced === false).modify({ synced: true })
    return { synced: processedIds.length, failed }
  } catch (e) {
    console.error('Sync batch failed:', e)
    return { synced: 0, failed: queue.length }
  }
}

// ============================================================
// PULL FIRESTORE → LOCAL (full sync on login)
// ============================================================
export async function pullFromFirestore(userId) {
  if (!navigator.onLine) return

  try {
    for (const col of COLLECTIONS) {
      const snap = await getDocs(collection(db, `users/${userId}/${col}`))
      if (snap.empty) continue

      const items = snap.docs.map(d => ({ ...d.data(), synced: true }))

      if (col === 'transactions') await localDB.transactions.bulkPut(items)
      else if (col === 'accounts') await localDB.accounts.bulkPut(items)
      else if (col === 'categories') await localDB.categories.bulkPut(items)
      else if (col === 'budgets') await localDB.budgets.bulkPut(items)
      else if (col === 'goals') await localDB.goals.bulkPut(items)
      else if (col === 'goalDeposits') await localDB.goalDeposits.bulkPut(items)
      else if (col === 'templates') await localDB.templates.bulkPut(items)
    }
  } catch (e) {
    console.error('Pull from Firestore failed:', e)
  }
}

// ============================================================
// REALTIME: dengarkan perubahan dari perangkat lain
// ============================================================
export function startRealtimeSync(userId, onChange) {
  const cols = ['transactions', 'accounts', 'categories', 'budgets', 'goals', 'goalDeposits']
  let timer = null
  const notify = () => { clearTimeout(timer); timer = setTimeout(onChange, 300) }

  const unsubs = cols.map(col =>
    onSnapshot(collection(db, `users/${userId}/${col}`), async (snap) => {
      let changed = false
      for (const change of snap.docChanges()) {
        if (change.doc.metadata.hasPendingWrites) continue // abaikan tulisan dari perangkat ini
        const table = localDB[col]
        if (!table) continue
        if (change.type === 'removed') {
          await table.delete(change.doc.id)
          changed = true
        } else {
          const { syncedAt, ...remote } = change.doc.data()
          const local = await table.get(change.doc.id)
          if (!local || (remote.updatedAt || 0) >= (local.updatedAt || 0)) {
            await table.put({ ...remote, synced: true })
            changed = true
          }
        }
      }
      if (changed) notify()
    }, (err) => console.error('Realtime sync error:', col, err))
  )

  return () => unsubs.forEach(u => u())
}
// ============================================================
// GENERIC PUSH / DELETE (dipakai semua koleksi)
// ============================================================
const DERIVED_FIELDS = ['spent', 'saved'] // dihitung ulang, jangan disimpan


// Sekali jalan: kirim SEMUA data lokal ke cloud (jalankan dari perangkat yang datanya paling lengkap)
export async function pushAllLocal(userId) {
  for (const col of ['transactions', 'accounts', 'budgets', 'goals', 'goalDeposits', 'categories']) {
    let items = await localDB[col].toArray()
    if (col === 'categories') items = items.filter(c => String(c.id).startsWith('cat_')) // hanya kategori buatan sendiri
    for (const item of items) {
      const { synced, spent, saved, ...rest } = item
      await setDoc(
        doc(db, `users/${userId}/${col}`, item.id),
        { ...rest, updatedAt: rest.updatedAt || Date.now() },
        { merge: true }
      )
    }
  }
}
export async function pushRecord(userId, col, record) {
  const id = record.id
  const data = { ...record, id, updatedAt: Date.now() }
  ;['spent', 'saved'].forEach(k => delete data[k]) // dihitung ulang, jangan disimpan

  await localDB[col].put({ ...data, synced: false })

  if (userId && userId !== 'local') {
    // TANPA await: SDK menyimpan di antrean offline dan mengirim saat online
    setDoc(doc(db, `users/${userId}/${col}`, id), { ...data, syncedAt: serverTimestamp() }, { merge: true })
      .then(() => localDB[col].update(id, { synced: true }))
      .catch(() => queueSync(col, id, 'set', data))
  } else {
    await queueSync(col, id, 'set', data) // belum login: dikirim saat login
  }
  return id
}

export async function deleteRecord(userId, col, id) {
  await localDB[col].delete(id)
  if (userId && userId !== 'local') {
    deleteDoc(doc(db, `users/${userId}/${col}`, id)).catch(() => queueSync(col, id, 'delete', null))
  } else {
    await queueSync(col, id, 'delete', null)
  }
}

export const pushTransaction = (u, t) =>
  pushRecord(u, 'transactions', { ...t, id: t.id || `txn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` })
export const pushAccount = (u, a) => pushRecord(u, 'accounts', { ...a, id: a.id || `acc_${Date.now()}` })
export const pushBudget = (u, b) => pushRecord(u, 'budgets', { ...b, id: b.id || `bud_${Date.now()}` })
export const pushGoal = (u, g) => pushRecord(u, 'goals', { ...g, id: g.id || `goal_${Date.now()}` })
export const deleteTransaction = (u, id) => deleteRecord(u, 'transactions', id)