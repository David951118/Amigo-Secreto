import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Scene } from '../components/Scene';

const STEPS = [
  {
    icon: '🏠',
    title: 'Crea tu sala',
    text: 'Ponle nombre, fecha, hora, lugar y el rango de precio de los regalos.',
  },
  {
    icon: '💬',
    title: 'Comparte el enlace',
    text: 'Envíalo por WhatsApp. Cada quien entra, escribe su nombre y deja sus deseos.',
  },
  {
    icon: '🎲',
    title: 'Haz el sorteo',
    text: 'Con un toque se reparten los amigos secretos y cada uno ve solo el suyo.',
  },
];

export function Landing() {
  const { user, loading } = useAuth();
  if (!loading && user && !user.isGuest) return <Navigate to="/salas" replace />;

  return (
    <>
      <section className="hero">
        <Scene />
        <div className="hero-content">
          <p className="eyebrow">Novenas · Aguinaldos · Familia</p>
          <h1>El amigo secreto de tu gente, sin papelitos</h1>
          <p className="hero-sub">
            Arma la sala, manda el enlace por WhatsApp y deja que el sorteo haga la magia. Nadie se saca a sí
            mismo y la cadena de regalos nunca se corta.
          </p>
          <div className="hero-actions">
            <Link to="/registro?volver=%2Fsalas%2Fnueva" className="btn btn-gold btn-big">
              Crear mi sala
            </Link>
            <Link to="/ingresar" className="btn btn-ghost btn-big">
              Ya tengo cuenta
            </Link>
          </div>
        </div>
      </section>

      <section className="wrap steps">
        <h2>Así de fácil se juega</h2>
        <div className="grid-3">
          {STEPS.map((s, i) => (
            <article className="card step" key={s.title}>
              <span className="step-icon" aria-hidden="true">
                {s.icon}
              </span>
              <h3>
                <span className="step-n">{i + 1}</span> {s.title}
              </h3>
              <p>{s.text}</p>
            </article>
          ))}
        </div>

        <div className="card promise">
          <h3>Un sorteo en el que se puede confiar</h3>
          <ul className="checks">
            <li>A nadie le toca regalarse a sí mismo.</li>
            <li>
              La entrega va en cadena: quien recibe su regalo entrega el siguiente, hasta volver al primero.
            </li>
            <li>Ni siquiera quien organiza puede ver a quién le tocó cada uno.</li>
            <li>Cada persona sabe qué quiere su amigo secreto, con varias opciones y observaciones.</li>
          </ul>
        </div>
      </section>
    </>
  );
}
