import axios, { AxiosError } from 'axios'
import type { Centre, Consent, Disclosure, Notification, Profile, Removal, RemovalStatus, Scan, ScanType, UsageLog, User } from '../types'

export const TOKEN_KEY = 'pec_token'
const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' })
http.interceptors.request.use(c => { const t = localStorage.getItem(TOKEN_KEY); if (t) c.headers.Authorization = `Bearer ${t}`; return c })
http.interceptors.response.use(r => r, (e: AxiosError) => {
  if (e.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) { localStorage.removeItem(TOKEN_KEY); window.location.assign('/login') }
  return Promise.reject(e)
})
export const errMsg = (e: unknown) => {
  const d = (e as AxiosError<{ message?: string; details?: { path: string; message: string }[] }>).response?.data
  return d?.details?.length ? d.details.map(x => `${x.path}: ${x.message}`).join('; ') : d?.message || (e as Error).message || 'Something went wrong'
}
const g = <T,>(u: string) => http.get<T>(u).then(r => r.data)

export const api = {
  register: (b: { name: string; email: string; password: string }) => http.post<{ token: string; user: User }>('/auth/register', b).then(r => r.data),
  login: (b: { email: string; password: string }) => http.post<{ token: string; user: User }>('/auth/login', b).then(r => r.data),
  me: () => g<User>('/auth/me'),
  updateAccount: (b: Partial<Pick<User, 'name' | 'emailAlerts'>>) => http.patch<User>('/account', b).then(r => r.data),
  changePassword: (b: { currentPassword: string; newPassword: string }) => http.post('/account/password', b),
  deleteAccount: (password: string) => http.delete('/account', { data: { password } }),
  exportData: () => http.get('/account/export', { responseType: 'blob' }).then(r => r.data as Blob),
  usageLogs: () => g<UsageLog[]>('/account/usage-logs'),
  profile: () => g<Profile>('/profile'),
  saveProfile: (b: Profile) => http.put<Profile>('/profile', b).then(r => r.data),
  deleteProfile: () => http.delete('/profile'),
  disclosures: () => g<{ version: string; items: Record<ScanType, Disclosure> }>('/consents/disclosures'),
  consents: () => g<Consent[]>('/consents'),
  grant: (scanType: ScanType) => http.post<Consent>('/consents', { scanType }).then(r => r.data),
  revoke: (scanType: ScanType) => http.delete(`/consents/${scanType}`),
  startScan: (types: ScanType[], photo?: File | null) => { const f = new FormData(); f.append('types', JSON.stringify(types)); if (photo) f.append('photo', photo); return http.post<Scan>('/scans', f).then(r => r.data) },
  scans: () => g<Pick<Scan, '_id' | 'createdAt' | 'risk' | 'results' | 'comparison'>[]>('/scans'),
  scan: (id: string) => g<Scan>(`/scans/${id}`),
  deleteScan: (id: string) => http.delete(`/scans/${id}`),
  deleteAllScans: () => http.delete('/scans'),
  riskRules: () => g<Record<string, { points: number; max?: number; label: string }>>('/scans/risk-rules'),
  directory: () => g<{ key: string; site: string; domain: string; optOutUrl: string }[]>('/removals/directory'),
  removals: () => g<Removal[]>('/removals'),
  removal: (id: string) => g<Removal>(`/removals/${id}`),
  createRemoval: (b: { scanId?: string; findingId?: string; directoryKey?: string; site?: string; siteUrl?: string; dataTypes?: string[]; evidence?: string }) => http.post<Removal>('/removals', b).then(r => r.data),
  editRemovalText: (id: string, requestText: string) => http.put<Removal>(`/removals/${id}/text`, { requestText }).then(r => r.data),
  setRemovalContact: (id: string, contactEmail: string) => http.put<Removal>(`/removals/${id}/contact`, { contactEmail }).then(r => r.data),
  reviewRemoval: (id: string) => http.post<Removal>(`/removals/${id}/review`).then(r => r.data),
  approveRemoval: (id: string) => http.post<Removal>(`/removals/${id}/approve`).then(r => r.data),
  setRemovalStatus: (id: string, status: RemovalStatus, note?: string) => http.post<Removal>(`/removals/${id}/status`, { status, note }).then(r => r.data),
  deleteRemoval: (id: string) => http.delete(`/removals/${id}`),
  centre: () => g<Centre>('/dashboard'),
  notifications: () => g<Notification[]>('/notifications'),
  readAll: () => http.post('/notifications/read-all'),
}
