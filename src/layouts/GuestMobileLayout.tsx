import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ClipboardList, Home, Wifi, WifiOff } from 'lucide-react';
import { useAuthStore, useGuestAuth } from '../store/useAuthStore';
import { useSocketStore } from '../store/useSocketStore';

export function GuestMobileLayout() {
  const guest = useGuestAuth();
  const token = useAuthStore((s) => s.token);
  const { connect, disconnect, connected } = useSocketStore();
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/guest/home';

  useEffect(() => {
    if (!token) return;
    connect(token);
    return () => disconnect();
  }, [token, connect, disconnect]);

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-slate-50 shadow-xl">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-brand-900 px-4 py-3 text-white">
        {!isHome && (
          <button type="button" onClick={() => navigate(-1)} className="rounded-full p-1 hover:bg-white/10" aria-label="Kembali">
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{guest?.hotel.name}</p>
          <p className="text-xs text-brand-100">Kamar {guest?.room.roomNumber}</p>
        </div>
        <span title={connected ? 'Terhubung real-time' : 'Menyambungkan...'}>
          {connected ? <Wifi className="h-4 w-4 text-emerald-300" /> : <WifiOff className="h-4 w-4 text-amber-300" />}
        </span>
      </header>

      <main className="flex-1 pb-20">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white">
        <NavItem to="/guest/home" label="Beranda" active={isHome} icon={<Home className="h-5 w-5" />} />
        <NavItem
          to="/guest/requests"
          label="Permintaan Saya"
          active={location.pathname.startsWith('/guest/requests')}
          icon={<ClipboardList className="h-5 w-5" />}
        />
      </nav>
    </div>
  );
}

function NavItem({ to, label, active, icon }: { to: string; label: string; active: boolean; icon: ReactNode }) {
  return (
    <Link
      to={to}
      className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${active ? 'text-brand-700' : 'text-slate-500'}`}
    >
      {icon}
      {label}
    </Link>
  );
}
