import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuthStore } from '../store/useAuthStore';
import { guestLogin, staffLogin } from '../test/fixtures';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/guest/checkin" element={<p>checkin</p>} />
        <Route path="/staff/login" element={<p>login</p>} />
        <Route path="/staff/board" element={<ProtectedRoute kind="staff"><p>board</p></ProtectedRoute>} />
        <Route path="/guest/home" element={<ProtectedRoute kind="guest"><p>guest home</p></ProtectedRoute>} />
        <Route
          path="/staff/catalog"
          element={<ProtectedRoute kind="staff" roles={['HOTEL_ADMIN', 'SUPER_ADMIN']}><p>catalog</p></ProtectedRoute>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('tanpa sesi: halaman tamu diarahkan ke /guest/checkin', () => {
    renderAt('/guest/home');
    expect(screen.getByText('checkin')).toBeInTheDocument();
  });

  it('tanpa sesi: halaman staf diarahkan ke /staff/login', () => {
    renderAt('/staff/board');
    expect(screen.getByText('login')).toBeInTheDocument();
  });

  it('token tamu tidak bisa membuka halaman staf', () => {
    useAuthStore.getState().setGuest(guestLogin);
    renderAt('/staff/board');
    expect(screen.getByText('login')).toBeInTheDocument();
  });

  it('STAFF diarahkan ke board saat membuka halaman khusus admin', () => {
    useAuthStore.getState().setStaff(staffLogin('STAFF'));
    renderAt('/staff/catalog');
    expect(screen.getByText('board')).toBeInTheDocument();
  });

  it('HOTEL_ADMIN dapat membuka catalog', () => {
    useAuthStore.getState().setStaff(staffLogin('HOTEL_ADMIN'));
    renderAt('/staff/catalog');
    expect(screen.getByText('catalog')).toBeInTheDocument();
  });
});
