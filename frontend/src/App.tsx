import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import History from './pages/History'
import Landing from './pages/Landing'
import Profile from './pages/Profile'
import RemovalDetail from './pages/RemovalDetail'
import Removals from './pages/Removals'
import Report from './pages/Report'
import Scan from './pages/Scan'
import Settings from './pages/Settings'
import Tools from './pages/Tools'
export default function App() {
  return <AuthProvider><BrowserRouter><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Auth mode="login" />} />
    <Route path="/register" element={<Auth mode="register" />} />
    <Route element={<ProtectedRoute />}><Route element={<Layout />}>
      <Route path="/dashboard" element={<Dashboard />} /><Route path="/profile" element={<Profile />} /><Route path="/scan" element={<Scan />} />
      <Route path="/reports/:id" element={<Report />} /><Route path="/history" element={<History />} />
      <Route path="/removals" element={<Removals />} /><Route path="/removals/:id" element={<RemovalDetail />} /><Route path="/settings" element={<Settings />} /><Route path="/tools" element={<Tools />} />
    </Route></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter></AuthProvider>
}
