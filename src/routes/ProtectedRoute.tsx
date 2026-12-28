import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import type { StaffRole } from '../types/api.types';

type Props =
  | { kind: 'guest'; children: ReactNode }
  | { kind: 'staff'; roles?: StaffRole[]; children: ReactNode };

export function ProtectedRoute(props: Props) {
  const token = useAuthStore((s) => s.token);
  const auth = useAuthStore((s) => s.auth);
  const location = useLocation();

  if (props.kind === 'guest') {
    if (!token || auth?.kind !== 'guest') return <Navigate to="/guest/checkin" replace />;
    return <>{props.children}</>;
  }

  if (!token || auth?.kind !== 'staff') {
    return <Navigate to="/staff/login" replace state={{ from: location.pathname }} />;
  }
  if (props.roles && !props.roles.includes(auth.user.role)) {
    return <Navigate to="/staff/board" replace />;
  }
  return <>{props.children}</>;
}
