import { create } from 'zustand'
import api from '../services/api'
import { generateSessionId } from '../utils/helpers'

const useCartStore = create((set, get) => ({
  items: [],
  count: 0,
  total: 0,
  loading: false,

  fetchCart: async () => {
    generateSessionId()
    set({ loading: true })
    try {
      const { data } = await api.get('/cart')
      set({ items: data.items, count: data.count, total: data.total, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  addItem: async (productId, quantity = 1) => {
    generateSessionId()
    const { data } = await api.post('/cart', { productId, quantity })
    await get().fetchCart()
    return data
  },

  updateQuantity: async (itemId, quantity) => {
    const state = get()
    const prev = state.items
    const updated = prev.map((item) =>
      item.id === itemId ? { ...item, quantity } : item
    )
    const diff = updated.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0)
    const prevTotal = prev.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0)
    const prevCount = prev.reduce((s, i) => s + i.quantity, 0)
    const newCount = updated.reduce((s, i) => s + i.quantity, 0)

    set({ items: updated, count: newCount, total: diff })
    try {
      await api.put(`/cart/${itemId}`, { quantity })
    } catch {
      set({ items: prev, count: prevCount, total: prevTotal })
    }
  },

  removeItem: async (itemId) => {
    const state = get()
    const removed = state.items.find((i) => i.id === itemId)
    if (!removed) return
    const prev = state.items
    const filtered = prev.filter((i) => i.id !== itemId)
    const newCount = filtered.reduce((s, i) => s + i.quantity, 0)
    const newTotal = filtered.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0)

    set({ items: filtered, count: newCount, total: newTotal })
    try {
      await api.delete(`/cart/${itemId}`)
    } catch {
      set({ items: prev, count: state.count, total: state.total })
    }
  },

  clearCart: async () => {
    await api.delete('/cart')
    set({ items: [], count: 0, total: 0 })
  },
}))

export default useCartStore
