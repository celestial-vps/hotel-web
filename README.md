# hotel-web

Frontend hotel concierge: React 18, Vite, TypeScript, Tailwind, React Router v6, Zustand, Axios, Socket.io-client.

- Tamu (mobile-first): `/guest/checkin?roomToken=qr-room-101`
- Staf (desktop-first): `/staff/login` → `/staff/board`, `/staff/rooms`, `/staff/catalog` (admin)

## Development

Jalankan backend `node-hotel` di port 4000, lalu:

```bash
npm install
npm run dev        # http://localhost:5173, /api & /socket.io di-proxy ke VITE_DEV_PROXY_TARGET
```

Variabel lingkungan ada di `.env.example`. `VITE_API_URL` kosong berarti same-origin (proxy Vite saat dev, nginx saat produksi).

## Tes & build

```bash
npm test           # Vitest + Testing Library (jsdom)
npm run build      # typecheck + vite build
```

## Docker

Image ini menyajikan `dist/` lewat nginx dan meneruskan `/api` serta `/socket.io` ke `API_UPSTREAM` (default `http://api:4000`). Stack lengkap dijalankan dari `docker-compose.yml` di repo `node-hotel`.
