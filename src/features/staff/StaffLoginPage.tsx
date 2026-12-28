import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { authApi } from '../../api/auth.api';
import { toApiError } from '../../api/axiosClient';
import { useAuthStore } from '../../store/useAuthStore';
import { Alert, Button, TextField } from '../../components/ui';

interface LocationState {
  from?: string;
}

type FormKey = 'hotelSlug' | 'email' | 'password';

export function StaffLoginPage() {
  const setStaff = useAuthStore((s) => s.setStaff);
  const auth = useAuthStore((s) => s.auth);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState | null)?.from ?? '/staff/board';

  const [form, setForm] = useState<Record<FormKey, string>>({ hotelSlug: 'grand-nusantara', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FormKey, string>>>({});

  if (auth?.kind === 'staff') return <Navigate to="/staff/board" replace />;

  const update = (key: FormKey) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await authApi.staffLogin({ hotelSlug: form.hotelSlug.trim(), email: form.email.trim(), password: form.password });
      setStaff(res);
      navigate(from.startsWith('/staff') ? from : '/staff/board', { replace: true });
    } catch (err) {
      const apiErr = toApiError(err);
      setError(apiErr.message);
      setFieldErrors(Object.fromEntries(apiErr.fieldErrors.map((f) => [f.field.replace(/^body\./, ''), f.message])));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-brand-900 p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl" noValidate>
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-brand-100 p-2.5 text-brand-700">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Staff Portal</h1>
            <p className="text-sm text-slate-500">Masuk untuk mengelola layanan tamu</p>
          </div>
        </div>

        {error && <Alert className="mb-4">{error}</Alert>}

        <div className="space-y-4">
          <TextField id="hotelSlug" label="Hotel" value={form.hotelSlug} onChange={(e) => update('hotelSlug')(e.target.value)} error={fieldErrors.hotelSlug} autoComplete="organization" required />
          <TextField id="email" label="Email" type="email" value={form.email} onChange={(e) => update('email')(e.target.value)} error={fieldErrors.email} autoComplete="username" required />
          <TextField id="password" label="Password" type="password" value={form.password} onChange={(e) => update('password')(e.target.value)} error={fieldErrors.password} autoComplete="current-password" required />
        </div>

        <Button type="submit" className="mt-6" size="lg" fullWidth loading={submitting}>
          {submitting ? 'Memproses...' : 'Masuk'}
        </Button>
      </form>
    </div>
  );
}
