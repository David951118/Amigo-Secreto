import PasswordInput from '../components/PasswordInput';
import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, User } from '../api';
import { useAuth } from '../auth';
import { SECURITY_QUESTIONS } from '../questions';

/** Un formulario de la cuenta: maneja envío, error y aviso de guardado. */
function useSave(run: () => Promise<{ user: User }>, onDone: () => void) {
  const { setUser } = useAuth();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaved(false);
    setBusy(true);
    try {
      setUser((await run()).user);
      setSaved(true);
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { submit, error, saved, busy };
}

function PasswordForm() {
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const form = useSave(
    () => api('PUT', '/auth/password', { currentPassword, newPassword }),
    () => {
      setCurrent('');
      setNew('');
    },
  );

  return (
    <form className="card form" onSubmit={form.submit}>
      <h2>Cambiar contraseña</h2>
      <label>
        Contraseña actual
        <PasswordInput value={currentPassword} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
      </label>
      <label>
        Contraseña nueva
        <PasswordInput value={newPassword} onChange={(e) => setNew(e.target.value)} required minLength={6} autoComplete="new-password" />
        <small>Mínimo 6 caracteres.</small>
      </label>
      {form.error && <p className="error" role="alert">{form.error}</p>}
      {form.saved && <p className="note" role="status">Contraseña actualizada.</p>}
      <button className="btn btn-primary" disabled={form.busy}>
        {form.busy ? 'Guardando…' : 'Guardar contraseña'}
      </button>
    </form>
  );
}

function SecurityForm() {
  const { user } = useAuth();
  const current = user!.securityQuestion;
  // Si la cuenta tiene una pregunta que ya no está en la lista, se conserva como opción.
  const options = current && !SECURITY_QUESTIONS.includes(current) ? [current, ...SECURITY_QUESTIONS] : SECURITY_QUESTIONS;
  const [securityQuestion, setQuestion] = useState(current ?? SECURITY_QUESTIONS[0]);
  const [securityAnswer, setAnswer] = useState('');
  const [currentPassword, setCurrent] = useState('');
  const form = useSave(
    () => api('PUT', '/auth/security', { currentPassword, securityQuestion, securityAnswer }),
    () => {
      setCurrent('');
      setAnswer('');
    },
  );

  return (
    <form className="card form" onSubmit={form.submit}>
      <h2>Pregunta de seguridad</h2>
      <p className="muted">
        {current
          ? 'Sirve para recuperar tu cuenta si olvidas la contraseña. Puedes cambiarla cuando quieras.'
          : 'Tu cuenta aún no tiene pregunta de seguridad. Agrégala para poder recuperar tu contraseña si la olvidas.'}
      </p>
      <label>
        Pregunta
        <select value={securityQuestion} onChange={(e) => setQuestion(e.target.value)}>
          {options.map((q) => (
            <option key={q}>{q}</option>
          ))}
        </select>
      </label>
      <label>
        Respuesta nueva
        <input value={securityAnswer} onChange={(e) => setAnswer(e.target.value)} required minLength={2} maxLength={80} autoComplete="off" />
      </label>
      <label>
        Contraseña actual
        <PasswordInput value={currentPassword} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
        <small>La pedimos para confirmar que eres tú.</small>
      </label>
      {form.error && <p className="error" role="alert">{form.error}</p>}
      {form.saved && <p className="note" role="status">Pregunta de seguridad actualizada.</p>}
      <button className="btn btn-primary" disabled={form.busy}>
        {form.busy ? 'Guardando…' : 'Guardar pregunta'}
      </button>
    </form>
  );
}

export function AccountPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <section className="wrap narrow stack">
      <div className="card">
        <h1>Mi cuenta</h1>
        <p className="account-name">
          {user!.firstName} {user!.lastName}
        </p>
        <p className="muted">{user!.email}</p>
        <button
          className="btn btn-plain"
          onClick={() => {
            logout();
            navigate('/', { replace: true });
          }}
        >
          Cerrar sesión
        </button>
      </div>
      <PasswordForm />
      <SecurityForm />
    </section>
  );
}
