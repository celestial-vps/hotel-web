import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { useSocketStore } from '../store/useSocketStore';

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  useAuthStore.setState({ token: null, auth: null });
  useCartStore.setState({ lines: [] });
  useSocketStore.setState({ socket: null, connected: false, connectionVersion: 0 });
});
