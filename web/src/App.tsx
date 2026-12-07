import { ReactNode, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import { NEQUI, PORTFOLIO_URL } from './contact';
import { AccountPage } from './pages/AccountPage';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { Landing } from './pages/Landing';
import { PrivacyPage } from './pages/PrivacyPage';
import { RecoverPage } from './pages/RecoverPage';
import { RoomFormPage } from './pages/RoomFormPage';
import { RoomPage } from './pages/RoomPage';

function Header() {
  const { user } = useAuth();
  return (
    <header className="topbar">
      <Link to={user ? '/salas' : '/'} className="brand">
        <span className="brand-mark" aria-hidden="true">
          🎁
        </span>
        Amigo Secreto
      </Link>
      <nav>
        {user && <Link to="/salas">Mis salas</Link>}
        {user && !user.isGuest && (
          <Link to="/cuenta" className="nav-account" aria-label="Mi cuenta">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.500 8 6.500" />
            </svg>
            <span>Mi cuenta</span>
          </Link>
        )}
        {user?.isGuest && (
          <Link to="/registro" className="btn btn-small btn-gold">
            Crear cuenta
          </Link>
        )}
        {!user && <Link to="/ingresar">Ingresar</Link>}
      </nav>
    </header>
  );
}


function Footer() {
  const [copied, setCopied] = useState(false);

  async function copyNequi() {
    try {
      await navigator.clipboard.writeText(NEQUI);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin permiso de portapapeles el número igual queda visible para copiarlo a mano.
    }
  }

  return (
    <footer className="footer">
      <div className="cenefa" aria-hidden="true" />
      <p>Hecho con cariño para las novenas, los aguinaldos y las reuniones en familia.</p>
      <p>
        <Link to="/privacidad">Privacidad y términos</Link>
      </p>
      <div className="footer-support">
        <p>
          ¿Sugerencias o ideas? Escríbeme desde{' '}
          <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer">
            mi página
          </a>
          .
        </p>
        <p>
          Si la app te sirvió, puedes apoyarla con un aporte voluntario por Nequi:{' '}
          <button className="nequi" onClick={copyNequi} title="Copiar número">
            {NEQUI.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3')} <span>{copied ? '¡Copiado!' : 'Copiar'}</span>
          </button>
        </p>
      </div>
    </footer>
  );
}

/** Rutas que necesitan sesión (de invitado o de cuenta). `account` exige cuenta registrada. */
function Private({ children, account }: { children: ReactNode; account?: boolean }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="center muted">Cargando…</p>;
  const back = `?volver=${encodeURIComponent(location.pathname)}`;
  if (!user) return <Navigate to={`/ingresar${back}`} replace />;
  if (account && user.isGuest) return <Navigate to={`/registro${back}`} replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/ingresar" element={<AuthPage mode="login" />} />
          <Route path="/registro" element={<AuthPage mode="register" />} />
          <Route path="/recuperar" element={<RecoverPage />} />
          <Route path="/privacidad" element={<PrivacyPage />} />
          <Route path="/cuenta" element={<Private account><AccountPage /></Private>} />
          <Route path="/salas" element={<Private><Dashboard /></Private>} />
          <Route path="/salas/nueva" element={<Private account><RoomFormPage /></Private>} />
          <Route path="/s/:code" element={<RoomPage />} />
          <Route path="/s/:code/editar" element={<Private account><RoomFormPage /></Private>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
