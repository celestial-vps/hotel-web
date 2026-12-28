import { useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BedDouble, BookOpen, Building2, Circle, KanbanSquare, LogOut } from 'lucide-react';
import { useAuthStore, useStaffAuth } from '../store/useAuthStore';
import { useSocketStore } from '../store/useSocketStore';
import { DEPARTMENT_LABEL } from '../lib/format';
import { isAdmin } from '../lib/permissions';

export function StaffPortalLayout() {
  const staff = useStaffAuth();
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  const { connect, disconnect, connected } = useSocketStore();
  const navigate = useNavigate();
  const admin = staff ? isAdmin(staff.user) : false;

  useEffect(() => {
    if (!token) return;
    connect(token);
    return () => disconnect();
  }, [token, connect, disconnect]);

  const handleLogout = () => {
    disconnect();
    logout();
    navigate('/staff/login', { replace: true });
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col bg-slate-900 p-4 text-white">
        <div className="mb-8 flex items-center gap-2 px-2">
          <Building2 className="h-6 w-6 text-brand-500" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{staff?.hotel.name}</p>
            <p className="text-xs text-slate-400">Operations Portal</p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          <NavLink to="/staff/board" className={linkClass}>
            <KanbanSquare className="h-4 w-4" /> Live Ticket Board
          </NavLink>
          <NavLink to="/staff/rooms" className={linkClass}>
            <BedDouble className="h-4 w-4" /> Status Kamar
          </NavLink>
          {admin && (
            <NavLink to="/staff/catalog" className={linkClass}>
              <BookOpen className="h-4 w-4" /> Catalog Manager
            </NavLink>
          )}
        </nav>

        <div className="border-t border-white/10 pt-4">
          <div className="mb-3 flex items-center gap-2 px-2 text-xs text-slate-400">
            <Circle className={`h-2.5 w-2.5 ${connected ? 'fill-emerald-400 text-emerald-400' : 'fill-amber-400 text-amber-400'}`} />
            {connected ? 'Real-time aktif' : 'Menyambungkan...'}
          </div>
          <div className="px-2">
            <p className="truncate text-sm font-medium">{staff?.user.name}</p>
            <p className="truncate text-xs text-slate-400">
              {staff?.user.role}
              {staff?.user.department ? ` · ${DEPARTMENT_LABEL[staff.user.department]}` : ''}
            </p>
          </div>
          <button type="button" onClick={handleLogout} className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  );
}
