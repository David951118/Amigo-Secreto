import PasswordInput from '../components/PasswordInput';
import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, Session } from '../api';
import { useAuth } from '../auth';

/** Recuperar la contraseña respondiendo la pregunta de seguridad elegida al registrarse. */
export function RecoverPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (!question) {
        const r = await api<{ question: string }>('POST', '/auth/recovery/question', { email });
        setQuestion(r.question);
      } else {
        setSession(await api<Session>('POST', '/auth/recovery/reset', { email, answer, password }));
        navigate('/salas', { replace: true });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="wrap narrow">
      <form className="card form" onSubmit={submit}>
        <h1>Recupera tu contraseña</h1>
        <p className="muted">
          {question
            ? 'Responde tu pregunta de seguridad y elige una contraseña nueva.'
            : 'Escribe el correo de tu cuenta y te mostraremos tu pregunta de seguridad.'}
        </p>

        <label>
          Correo electrónico
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            readOnly={!!question}
            autoComplete="email"
          />
        </label>

        {question && (
          <>
            <label>
              {question}
              <input value={answer} onChange={(e) => setAnswer(e.target.value)} required maxLength={80} autoComplete="off" autoFocus />
              <small>No importan las mayúsculas ni las tildes.</small>
            </label>
            <label>
              Contraseña nueva
              <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete="new-password" />
              <small>Mínimo 6 caracteres.</small>
            </label>
          </>
        )}

        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-big" disabled={busy}>
          {busy ? 'Un momento…' : question ? 'Cambiar contraseña e ingresar' : 'Continuar'}
        </button>
        <p className="center muted">
          <Link to="/ingresar">Volver a ingresar</Link>
        </p>
      </form>
    </section>
  );
}
