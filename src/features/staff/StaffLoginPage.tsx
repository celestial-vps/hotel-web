import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Building2, Loader2 } from 'lucide-react';
import { authApi } from '../../api/auth.api';
import { toApiError } from '../../api/axiosClient';
import { useAuthStore } from '../../store/useAuthStore';

interface LocationState {
  from?: string;
}

export function StaffLoginPage() {
  const setStaff = useAuthStore((s) => s.setStaff);
  const auth = useAuthStore((s) => s.auth);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState | null)?.from ?? '/staff/board';

  const [form, setForm] = useState({ hotelSlug: 'grand-nusantara', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (auth?.kind === 'staff') return <Navigate to="/staff/board" replace />;

  const update = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await authApi.staffLogin({
        hotelSlug: form.hotelSlug.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      setStaff(res);
      navigate(from.startsWith('/staff') ? from : '/staff/board', { replace: true });
    } catch (err) {
      const apiErr = toApiError(err);
      setError(apiErr.message);
      setFieldErrors(
        Object.fromEntries(apiErr.fieldErrors.map((f) => [f.field.replace(/^body\./, ''), f.message])),
      );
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

        {error && <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        <div className="space-y-4">
          <Field id="hotelSlug" label="Hotel" value={form.hotelSlug} onChange={update('hotelSlug')} error={fieldErrors['hotelSlug']} autoComplete="organization" />
          <Field id="email" label="Email" type="email" value={form.email} onChange={update('email')} error={fieldErrors['email']} autoComplete="username" />
          <Field id="password" label="Password" type="password" value={form.password} onChange={update('password')} error={fieldErrors['password']} autoComplete="current-password" />
        </div>

        <button type="submit" className="btn-primary mt-6 w-full py-2.5" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Memproses...' : 'Masuk'}
        </button>
      </form>
    </div>
  );
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  autoComplete?: string;
}

function Field({ id, label, value, onChange, error, type = 'text', autoComplete }: FieldProps) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        className={`input ${error ? 'border-rose-400' : ''}`}
        value={value}
        required
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
      />
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
