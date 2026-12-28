import { beforeEach, describe, expect, it, vi } from 'vitest';
import { guestLogin } from '../test/fixtures';

type Listener = (arg: unknown) => void;

/** Socket.io-client palsu: merekam listener & memungkinkan test memicu event bawaan. */
class FakeClientSocket {
  listeners = new Map<string, Listener[]>();
  connect = vi.fn(() => this);
  disconnect = vi.fn(() => this);
  on(event: string, fn: Listener) {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), fn]);
    return this;
  }
  fire(event: string, arg: unknown) {
    this.listeners.get(event)?.forEach((fn) => fn(arg));
  }
}

const sockets: FakeClientSocket[] = [];
vi.mock('socket.io-client', () => ({
  io: vi.fn(() => {
    const s = new FakeClientSocket();
    sockets.push(s);
    return s;
  }),
}));

// setup.ts sudah memuat store dengan socket.io-client asli; muat ulang agar memakai mock di atas.
vi.resetModules();
const { useSocketStore } = await import('./useSocketStore');
const { useAuthStore } = await import('./useAuthStore');

function latest(): FakeClientSocket {
  const s = sockets[sockets.length - 1];
  if (!s) throw new Error('socket belum dibuat');
  return s;
}

describe('useSocketStore', () => {
  beforeEach(() => {
    // Instance store di file ini terpisah dari yang di-reset setup.ts.
    useSocketStore.getState().disconnect();
    useSocketStore.setState({ connectionVersion: 0 });
    sockets.length = 0;
    useAuthStore.getState().setGuest(guestLogin);
  });

  it('connect -> connected & connectionVersion bertambah setiap (re)connect', () => {
    useSocketStore.getState().connect('t1');
    latest().fire('connect', undefined);
    latest().fire('connect', undefined);
    expect(useSocketStore.getState()).toMatchObject({ connected: true, connectionVersion: 2 });
  });

  it('token sama tidak membuat koneksi ganda; token baru mengganti koneksi lama', () => {
    useSocketStore.getState().connect('t1');
    useSocketStore.getState().connect('t1');
    expect(sockets).toHaveLength(1);
    useSocketStore.getState().connect('t2');
    expect(sockets).toHaveLength(2);
    expect(sockets[0]?.disconnect).toHaveBeenCalled();
  });

  it('handshake ditolak "Unauthorized" -> sesi dihapus & socket ditutup', () => {
    useSocketStore.getState().connect('t1');
    latest().fire('connect_error', new Error('Unauthorized'));
    expect(useAuthStore.getState().token).toBeNull();
    expect(useSocketStore.getState().socket).toBeNull();
  });

  it('error jaringan biasa tidak menghapus sesi', () => {
    useSocketStore.getState().connect('t1');
    latest().fire('connect_error', new Error('xhr poll error'));
    expect(useAuthStore.getState().token).toBe('guest-token');
    expect(useSocketStore.getState().connected).toBe(false);
  });

  it('diputus server -> mencoba connect ulang (handshake menentukan token masih sah)', () => {
    useSocketStore.getState().connect('t1');
    latest().fire('connect', undefined);
    latest().fire('disconnect', 'io server disconnect');
    expect(useSocketStore.getState().connected).toBe(false);
    expect(latest().connect).toHaveBeenCalledTimes(1);
  });

  it('putus karena jaringan diserahkan ke auto-reconnect bawaan', () => {
    useSocketStore.getState().connect('t1');
    latest().fire('disconnect', 'transport close');
    expect(latest().connect).not.toHaveBeenCalled();
  });
});
