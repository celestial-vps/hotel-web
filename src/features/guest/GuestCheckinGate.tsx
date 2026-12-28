import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { QrCode } from 'lucide-react';
import { authApi } from '../../api/auth.api';
import { errorMessage } from '../../api/axiosClient';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';

export function GuestCheckinGate() {
  const [params] = useSearchParams();
  const roomToken = params.get('roomToken')?.trim() ?? '';
  const navigate = useNavigate();
  const setGuest = useAuthStore((s) => s.setGuest);
  const auth = useAuthStore((s) => s.auth);
  const clearCart = useCartStore((s) => s.clear);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // Guard StrictMode: jangan panggil API dua kali.
    if (!roomToken || started.current) return;
    started.current = true;

    authApi
      .guestQr({ qrStaticToken: roomToken })
      .then((res) => {
        clearCart();
        setGuest(res);
        navigate('/guest/home', { replace: true });
      })
      .catch((err: unknown) => setError(errorMessage(err)));
  }, [roomToken, setGuest, clearCart, navigate]);

  // Tanpa token di URL tapi sesi masih ada: langsung ke beranda.
  if (!roomToken && auth?.kind === 'guest') return <Navigate to="/guest/home" replace />;

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-slate-50 px-6 shadow-xl">
      {roomToken && !error ? (
        <LoadingSpinner label="Memverifikasi kamar Anda..." />
      ) : (
        <EmptyState
          icon={QrCode}
          title={error ? 'Check-in gagal' : 'Scan QR di kamar Anda'}
          description={
            error ?? 'Silakan scan kode QR yang tersedia di kamar untuk mengakses layanan hotel.'
          }
        />
      )}
    </div>
  );
}
