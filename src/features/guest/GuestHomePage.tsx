import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Check, ClipboardList, Copy, Flower2, Sparkles, UtensilsCrossed, Wifi } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useGuestAuth } from '../../store/useAuthStore';
import { CATEGORY_SLUG, formatDateTime } from '../../lib/format';

interface Tile {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
  color: string;
}

const TILES: Tile[] = [
  { to: '/guest/compendium', label: 'Compendium', description: 'Info & fasilitas hotel', icon: BookOpen, color: 'bg-indigo-100 text-indigo-700' },
  { to: `/guest/services/${CATEGORY_SLUG.IN_ROOM_DINING}`, label: 'In-Room Dining', description: 'Pesan makanan ke kamar', icon: UtensilsCrossed, color: 'bg-orange-100 text-orange-700' },
  { to: `/guest/services/${CATEGORY_SLUG.HOUSEKEEPING}`, label: 'Housekeeping', description: 'Kebersihan & perlengkapan', icon: Sparkles, color: 'bg-teal-100 text-teal-700' },
  { to: `/guest/services/${CATEGORY_SLUG.SPA}`, label: 'Spa', description: 'Relaksasi & perawatan', icon: Flower2, color: 'bg-pink-100 text-pink-700' },
  { to: '/guest/requests', label: 'My Requests', description: 'Status & chat permintaan', icon: ClipboardList, color: 'bg-sky-100 text-sky-700' },
];

export function GuestHomePage() {
  const guest = useGuestAuth();
  const [copied, setCopied] = useState(false);
  if (!guest) return null;

  const { hotel, room, session } = guest;

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(hotel.wifi.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-5 p-4">
      <section className="rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 p-5 text-white shadow-lg">
        <p className="text-sm text-brand-100">Selamat datang,</p>
        <h1 className="text-2xl font-bold">{session.guestName}</h1>
        <div className="mt-4 flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-brand-100">Kamar</p>
            <p className="text-3xl font-bold">{room.roomNumber}</p>
          </div>
          <div className="text-right text-xs text-brand-100">
            <p>Check-out</p>
            <p className="font-semibold text-white">{formatDateTime(session.checkOutAt)}</p>
          </div>
        </div>
      </section>

      {hotel.wifi.ssid && (
        <section className="card flex items-center gap-3 p-4">
          <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700">
            <Wifi className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-500">Wi-Fi</p>
            <p className="truncate font-semibold">{hotel.wifi.ssid}</p>
            <p className="truncate font-mono text-sm text-slate-600">{hotel.wifi.password}</p>
          </div>
          <button type="button" onClick={copyPassword} className="btn-secondary px-3" aria-label="Salin password Wi-Fi">
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          </button>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Layanan</h2>
        <div className="grid grid-cols-2 gap-3">
          {TILES.map((tile) => (
            <Link
              key={tile.to}
              to={tile.to}
              className="card flex flex-col gap-3 p-4 transition hover:shadow-md active:scale-[0.98] last:col-span-2"
            >
              <div className={`w-fit rounded-xl p-2.5 ${tile.color}`}>
                <tile.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold">{tile.label}</p>
                <p className="text-xs text-slate-500">{tile.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {hotel.address && <p className="text-center text-xs text-slate-400">{hotel.address}</p>}
    </div>
  );
}
