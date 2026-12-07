import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, RoomSummary } from '../api';
import { useAuth } from '../auth';
import { formatDate, formatTime } from '../format';

function RoomCard({ room }: { room: RoomSummary }) {
  return (
    <Link to={`/s/${room.code}`} className="card room-card">
      <div className="room-card-top">
        <span className={`pill ${room.status === 'drawn' ? 'pill-done' : 'pill-open'}`}>
          {room.status === 'drawn' ? 'Sorteo hecho' : 'Esperando sorteo'}
        </span>
        {room.isOwner && <span className="pill pill-owner">Organizas</span>}
      </div>
      <h3>{room.name}</h3>
      <p className="muted">
        📅 {formatDate(room.eventDate)}
        {room.eventTime && ` · ${formatTime(room.eventTime)}`}
      </p>
      {room.place && <p className="muted">📍 {room.place}</p>}
      <p className="muted">
        👥 {room.participants} {room.participants === 1 ? 'participante' : 'participantes'}
        {!room.isParticipant && ' · tú no juegas'}
      </p>
    </Link>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<RoomSummary[]>('GET', '/rooms/mine')
      .then(setRooms)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <section className="wrap">
      <div className="page-head">
        <div>
          <h1>Hola, {user!.firstName} 👋</h1>
          <p className="muted">Aquí están las salas que organizas y en las que juegas.</p>
        </div>
        <Link to="/salas/nueva" className="btn btn-primary">
          + Nueva sala
        </Link>
      </div>

      {user!.isGuest && (
        <div className="card banner">
          <div>
            <strong>Guarda tus juegos y organiza los tuyos</strong>
            <p>
              Por ahora tus salas solo se ven en este dispositivo. Crea tu cuenta para no perderlas y abrir tus
              propias salas.
            </p>
          </div>
          <Link to="/registro" className="btn btn-gold">
            Crear cuenta
          </Link>
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {rooms === null && !error && <p className="muted">Cargando tus salas…</p>}
      {rooms?.length === 0 && (
        <div className="card empty">
          <span className="empty-icon" aria-hidden="true">🎄</span>
          <h3>Todavía no tienes salas</h3>
          <p className="muted">Crea la primera y comparte el enlace con tu familia o tus amigos.</p>
          <Link to="/salas/nueva" className="btn btn-primary">
            Crear mi primera sala
          </Link>
        </div>
      )}
      {rooms && rooms.length > 0 && (
        <div className="grid-3">
          {rooms.map((r) => (
            <RoomCard key={r.code} room={r} />
          ))}
        </div>
      )}
    </section>
  );
}
