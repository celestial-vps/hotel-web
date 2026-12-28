import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { GuestMobileLayout } from './layouts/GuestMobileLayout';
import { StaffPortalLayout } from './layouts/StaffPortalLayout';
import { GuestCheckinGate } from './features/guest/GuestCheckinGate';
import { GuestHomePage } from './features/guest/GuestHomePage';
import { CompendiumPage } from './features/guest/CompendiumPage';
import { ServiceCatalogPage } from './features/guest/ServiceCatalogPage';
import { MyRequestsPage } from './features/guest/MyRequestsPage';
import { StaffLoginPage } from './features/staff/StaffLoginPage';
import { LiveTicketBoardPage } from './features/staff/LiveTicketBoardPage';
import { CatalogManagerPage } from './features/staff/CatalogManagerPage';
import { RoomStatusPage } from './features/staff/RoomStatusPage';
import { buttonClasses, EmptyState } from './components/ui';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/staff/login" replace />} />

        {/* Guest */}
        <Route path="/guest/checkin" element={<GuestCheckinGate />} />
        <Route
          path="/guest"
          element={
            <ProtectedRoute kind="guest">
              <GuestMobileLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="home" replace />} />
          <Route path="home" element={<GuestHomePage />} />
          <Route path="compendium" element={<CompendiumPage />} />
          <Route path="services/:category" element={<ServiceCatalogPage />} />
          <Route path="requests" element={<MyRequestsPage />} />
        </Route>

        {/* Staff */}
        <Route path="/staff/login" element={<StaffLoginPage />} />
        <Route
          path="/staff"
          element={
            <ProtectedRoute kind="staff">
              <StaffPortalLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="board" replace />} />
          <Route path="board" element={<LiveTicketBoardPage />} />
          <Route path="rooms" element={<RoomStatusPage />} />
          <Route
            path="catalog"
            element={
              <ProtectedRoute kind="staff" roles={['HOTEL_ADMIN', 'SUPER_ADMIN']}>
                <CatalogManagerPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route
          path="*"
          element={
            <div className="flex min-h-screen items-center justify-center">
              <EmptyState
                icon={MapPinOff}
                title="Halaman tidak ditemukan"
                action={<Link to="/" className={buttonClasses()}>Kembali</Link>}
              />
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
