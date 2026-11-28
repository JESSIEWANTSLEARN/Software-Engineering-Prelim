import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ROLE_HOME } from './constants/cabuyao'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import { AdminDashboard } from './pages/AdminDashboard'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResidentDashboard } from './pages/ResidentDashboard'
import { StaffDashboard } from './pages/StaffDashboard'

function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) {
    return <div className="center-screen">Loading Cabuyao HAIN Center portal...</div>
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <Navigate to={ROLE_HOME[user.role] || '/resident'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/resident"
            element={
              <ProtectedRoute allowedRoles={['resident']}>
                <ResidentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={['health_staff', 'admin']}>
                <StaffDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
