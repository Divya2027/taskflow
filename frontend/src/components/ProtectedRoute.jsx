import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-light-surface text-light-on-surface gap-3">
        <div className="w-9 h-9 rounded-full border-2 border-light-outline-variant border-t-light-primary animate-spin" />
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Loading TaskFlow workspace...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
