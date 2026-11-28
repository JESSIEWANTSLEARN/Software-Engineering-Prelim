import { Navigate, useLocation } from 'react-router-dom'
import { ROLE_HOME } from '../constants/cabuyao'
import { useAuth } from '../context/useAuth'

export function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <div className="center-screen">Loading Cabuyao HAIN Center portal...</div>
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const targetHome = ROLE_HOME[user.role] || '/login'
    return (
      <Navigate
        to={targetHome}
        state={{
          accessDenied: `Access denied for "${location.pathname}". Redirected to your ${user.role.replace('_', ' ')} portal (TC-05 RBAC Guard).`,
        }}
        replace
      />
    )
  }

  return children
}
