import { create } from 'zustand'
import api from '../services/api'

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('token') || null,
  loading: false,

  setUser: (user) => set({ user }),

  login: async (email, password) => {
    set({ loading: true })
    try {
      const { data } = await api.post('/auth/login', { email, password })
      localStorage.setItem('token', data.token)
      set({ user: data.user, token: data.token, loading: false })
      return data
    } catch (err) {
      set({ loading: false })
      throw err
    }
  },

  register: async (userData) => {
    set({ loading: true })
    try {
      const { data } = await api.post('/auth/register', userData)
      localStorage.setItem('token', data.token)
      set({ user: data.user, token: data.token, loading: false })
      return data
    } catch (err) {
      set({ loading: false })
      throw err
    }
  },

  fetchMe: async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    try {
      const { data } = await api.get('/auth/me')
      set({ user: data, token })
    } catch {
      localStorage.removeItem('token')
      set({ user: null, token: null })
    }
  },

  logout: () => {
    localStorage.removeItem('token')
    set({ user: null, token: null })
    window.location.href = '/'
  },

  isAdmin: () => get().user?.role === 'ADMIN',
  isVendor: () => get().user?.role === 'VENDOR',
  isCustomer: () => get().user?.role === 'CUSTOMER',
  isAuthenticated: () => !!get().token,
}))

export default useAuthStore
