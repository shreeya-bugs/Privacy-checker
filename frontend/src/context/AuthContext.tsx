import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, TOKEN_KEY } from '../services/api'
import type { User } from '../types'
interface Ctx { user: User | null; loading: boolean; login: (e: string, p: string) => Promise<void>; register: (n: string, e: string, p: string) => Promise<void>; logout: () => void; setUser: (u: User | null) => void }
const AuthCtx = createContext<Ctx | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY))
  useEffect(() => { if (localStorage.getItem(TOKEN_KEY)) api.me().then(setUser).catch(() => localStorage.removeItem(TOKEN_KEY)).finally(() => setLoading(false)) }, [])
  const done = (r: { token: string; user: User }) => { localStorage.setItem(TOKEN_KEY, r.token); setUser(r.user) }
  const login = useCallback(async (email: string, password: string) => done(await api.login({ email, password })), [])
  const register = useCallback(async (name: string, email: string, password: string) => done(await api.register({ name, email, password })), [])
  const logout = useCallback(() => { localStorage.removeItem(TOKEN_KEY); setUser(null) }, [])
  return <AuthCtx.Provider value={{ user, loading, login, register, logout, setUser }}>{children}</AuthCtx.Provider>
}
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => { const c = useContext(AuthCtx); if (!c) throw new Error('useAuth outside AuthProvider'); return c }
