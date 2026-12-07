import PasswordInput from '../components/PasswordInput';
import { FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, Session } from '../api';
import { useAuth } from '../auth';
import { SECURITY_QUESTIONS } from '../questions';

const QUESTIONS = SECURITY_QUESTIONS;

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, setSession } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Solo rutas internas, para que el enlace no pueda mandar a otro sitio.
  const requested = params.get('volver') ?? '';
  const back = requested.startsWith('/') && !requested.startsWith('//') ? requested : '/salas';
  const query = params.get('volver') ? `?volver=${encodeURIComponent(back)}` : '';

  const [firstName, setFirstName] = useState(user?.isGuest ? user.firstName : '');
  const [lastName, setLastName] = useState(user?.isGuest ? user.lastName : '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [securityQuestion, setSecurityQuestion] = useState(QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const register = mode === 'register';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const session = await api<Session>(
        'POST',
        register ? '/auth/register' : '/auth/login',
        register ? { firstName, lastName, email, password, securityQuestion, securityAnswer } : { email, password },
      );
      setSession(session);
      navigate(back, { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="wrap narrow">
      <form className="card form" onSubmit={submit}>
        <h1>{register ? 'Crea tu cuenta' : 'Bienvenido de nuevo'}</h1>
        <p className="muted">
          {register
            ? 'Con tu cuenta puedes abrir tus propias salas y ver tus juegos desde cualquier dispositivo.'
            : 'Ingresa para ver tus salas y crear nuevas.'}
        </p>
        {user?.isGuest && (
          <p className="note">Las salas en las que ya participas quedarán guardadas en tu cuenta.</p>
        )}

        {register && (
          <div className="row-2">
            <label>
              Nombre
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} required maxLength={40} autoComplete="given-name" />
            </label>
            <label>
              Apellido
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} required maxLength={40} autoComplete="family-name" />
            </label>
          </div>
        )}
        <label>
          Correo electrónico
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          Contraseña
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={register ? 6 : 1}
            autoComplete={register ? 'new-password' : 'current-password'}
          />
          {register && <small>Mínimo 6 caracteres.</small>}
        </label>

        {register && (
          <fieldset>
            <legend>Pregunta de seguridad</legend>
            <p className="muted small">Con ella podrás recuperar tu cuenta si olvidas la contraseña.</p>
            <select value={securityQuestion} onChange={(e) => setSecurityQuestion(e.target.value)} aria-label="Pregunta de seguridad">
              {QUESTIONS.map((q) => (
                <option key={q}>{q}</option>
              ))}
            </select>
            <input
              value={securityAnswer}
              onChange={(e) => setSecurityAnswer(e.target.value)}
              required
              minLength={2}
              maxLength={80}
              placeholder="Tu respuesta"
              aria-label="Respuesta a la pregunta de seguridad"
              autoComplete="off"
            />
          </fieldset>
        )}
        {!register && (
          <p className="forgot">
            <Link to="/recuperar">¿Olvidaste tu contraseña?</Link>
          </p>
        )}

        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-big" disabled={busy}>
          {busy ? 'Un momento…' : register ? 'Crear cuenta' : 'Ingresar'}
        </button>
        {register && (
          <p className="center muted small">
            Al crear tu cuenta aceptas los <Link to="/privacidad">términos y la política de privacidad</Link>.
          </p>
        )}
        <p className="center muted">
          {register ? (
            <>¿Ya tienes cuenta? <Link to={`/ingresar${query}`}>Ingresa</Link></>
          ) : (
            <>¿Primera vez? <Link to={`/registro${query}`}>Crea tu cuenta</Link></>
          )}
        </p>
      </form>
    </section>
  );
}
