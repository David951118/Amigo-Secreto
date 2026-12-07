import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, RoomView, Session, Wish } from '../api';
import { useAuth } from '../auth';
import { formatBudget, formatDate, formatDeadline, formatTime } from '../format';

type Act = (run: () => Promise<RoomView>) => Promise<boolean>;

export function RoomPage() {
  const { code = '' } = useParams();
  const { user, loading: authLoading, setSession } = useAuth();
  const [room, setRoom] = useState<RoomView | null>(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  // Los refrescos automáticos son silenciosos: un fallo de red pasajero no tumba la pantalla.
  const load = useCallback(
    (silent = false) =>
      api<RoomView>('GET', `/rooms/${code}`)
        .then((r) => {
          setRoom(r);
          setError('');
        })
        .catch((e) => {
          if (!silent) setError(e.message);
        }),
    [code],
  );

  useEffect(() => {
    if (!authLoading) load();
  }, [authLoading, user?.id, load]);

  // Mientras se espera el sorteo, la sala se refresca sola.
  // Después, el organizador sigue viendo en vivo quién ya abrió su amigo secreto.
  const waiting = room
    ? room.status === 'open'
      ? !!room.me || room.isOwner
      : room.isOwner && room.participants.some((p) => !p.seen)
    : false;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [waiting, load]);

  const act: Act = async (run) => {
    setActionError('');
    try {
      setRoom(await run());
      return true;
    } catch (e) {
      setActionError((e as Error).message);
      return false;
    }
  };

  if (error) {
    return (
      <section className="wrap narrow">
        <div className="card empty">
          <span className="empty-icon" aria-hidden="true">🕯️</span>
          <h3>{error}</h3>
          <Link to="/" className="btn btn-primary">Ir al inicio</Link>
        </div>
      </section>
    );
  }
  if (!room) return <p className="center muted">Abriendo la sala…</p>;

  const drawn = room.status === 'drawn';

  return (
    <section className="wrap room">
      <EventCard room={room} />
      {actionError && <p className="error" role="alert">{actionError}</p>}

      {drawn && room.isOwner && <DrawnOwnerPanel room={room} />}
      {drawn && room.match && <Reveal room={room} />}
      {drawn && !room.match && !room.isOwner && (
        <div className="card empty">
          <span className="empty-icon" aria-hidden="true">🎁</span>
          <h3>El sorteo de esta sala ya se hizo</h3>
          <p className="muted">
            Si participaste, ingresa con tu cuenta o abre el enlace en el dispositivo donde te inscribiste.
          </p>
          {!user && <Link to={`/ingresar?volver=${encodeURIComponent(`/s/${room.code}`)}`} className="btn btn-primary">Ingresar</Link>}
        </div>
      )}

      {!drawn && room.isOwner && <OwnerPanel room={room} act={act} />}
      {!drawn && !room.me && !room.isOwner && room.joinClosed && (
        <div className="card empty">
          <span className="empty-icon" aria-hidden="true">⏳</span>
          <h3>Las inscripciones ya cerraron</h3>
          <p className="muted">
            La fecha límite era el {formatDeadline(room.joinDeadline!, room.joinDeadlineTime)}. Pídele a{' '}
            {room.ownerName} que la amplíe si todavía quieres jugar.
          </p>
        </div>
      )}
      {!drawn && !room.me && !room.isOwner && !room.joinClosed && (
        <JoinForm
          room={room}
          onJoined={(r) => {
            if (r.token && r.user) setSession({ token: r.token, user: r.user });
            setRoom(r.room);
          }}
        />
      )}
      {!drawn && room.me && <WishForm key={room.me.id} room={room} act={act} />}

      {(room.me || room.isOwner) && <Participants room={room} act={act} />}

      {user?.isGuest && room.me && (
        <div className="card banner">
          <div>
            <strong>No pierdas tu amigo secreto</strong>
            <p>
              Tu participación está guardada solo en este dispositivo. Crea tu cuenta para verla desde cualquier
              lugar y organizar tus propios juegos.
            </p>
          </div>
          <Link to={`/registro?volver=${encodeURIComponent(`/s/${room.code}`)}`} className="btn btn-gold">
            Crear cuenta
          </Link>
        </div>
      )}
    </section>
  );
}

function EventCard({ room }: { room: RoomView }) {
  return (
    <header className="card event">
      <div className="cenefa" aria-hidden="true" />
      <p className="eyebrow">Amigo secreto · organiza {room.ownerName}</p>
      <h1>{room.name}</h1>
      {room.message && <p className="event-message">“{room.message}”</p>}
      <dl className="facts">
        <div>
          <dt>📅 Cuándo</dt>
          <dd>
            {formatDate(room.eventDate)}
            {room.eventTime && ` · ${formatTime(room.eventTime)}`}
          </dd>
        </div>
        {room.place && (
          <div>
            <dt>📍 Dónde</dt>
            <dd>{room.place}</dd>
          </div>
        )}
        <div>
          <dt>💰 Valor del regalo</dt>
          <dd>{formatBudget(room.budgetMin, room.budgetMax)}</dd>
        </div>
        {room.joinDeadline && room.status === 'open' && (
          <div>
            <dt>⏳ Sorteo automático</dt>
            <dd>
              {room.joinClosed
                ? 'Inscripciones cerradas'
                : `El ${formatDeadline(room.joinDeadline, room.joinDeadlineTime)}`}
            </dd>
          </div>
        )}
      </dl>
    </header>
  );
}

function JoinForm({
  room,
  onJoined,
}: {
  room: RoomView;
  onJoined: (r: Partial<Session> & { room: RoomView }) => void;
}) {
  const { user } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onJoined(await api('POST', `/rooms/${room.code}/join`, { firstName, lastName }));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>¡Te invitaron a jugar! 🎉</h2>
      <p className="muted">Escribe tu nombre para entrar a la sala. Luego nos cuentas qué te gustaría recibir.</p>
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
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primary btn-big" disabled={busy}>
        {busy ? 'Entrando…' : 'Entrar a la sala'}
      </button>
      {!user && (
        <p className="center muted">
          ¿Ya tienes cuenta? <Link to={`/ingresar?volver=${encodeURIComponent(`/s/${room.code}`)}`}>Ingresa primero</Link>
        </p>
      )}
    </form>
  );
}

function WishForm({ room, act }: { room: RoomView; act: Act }) {
  const me = room.me!;
  const [editing, setEditing] = useState(!me.ready);
  const [wishes, setWishes] = useState<Wish[]>(me.wishes.length ? me.wishes : [{ text: '', note: '' }]);
  const [observations, setObservations] = useState(me.observations ?? '');
  const [busy, setBusy] = useState(false);

  const change = (i: number, patch: Partial<Wish>) =>
    setWishes((list) => list.map((w, j) => (j === i ? { ...w, ...patch } : w)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const ok = await act(() =>
      api<RoomView>('PUT', `/rooms/${room.code}/me`, {
        wishes: wishes.filter((w) => w.text.trim()).map((w) => ({ text: w.text, note: w.note ?? '' })),
        observations,
        ready: true,
      }),
    );
    setBusy(false);
    if (ok) setEditing(false);
  }

  if (!editing) {
    return (
      <div className="card waiting">
        <span className="waiting-icon" aria-hidden="true">🕯️</span>
        <h2>¡Listo, {me.firstName}! Ya estás en el juego</h2>
        <p className="muted">
          Cuando {room.isOwner ? 'hagas' : `${room.ownerName} haga`} el sorteo, aquí mismo aparecerá tu amigo
          secreto. Puedes cerrar esta página y volver con el mismo enlace.
        </p>
        <div className="my-wishes">
          <h3>Lo que pediste</h3>
          <WishList wishes={me.wishes} observations={me.observations} />
        </div>
        <button className="btn btn-plain" onClick={() => setEditing(true)}>
          ✏️ Cambiar mis deseos
        </button>
      </div>
    );
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>¿Qué te gustaría recibir, {me.firstName}?</h2>
      <p className="muted">
        Dale pistas a tu amigo secreto.{' '}
        {room.maxOptions > 1 ? `Puedes dejar hasta ${room.maxOptions} opciones, de la que más quieres a la que menos.` : ''}{' '}
        Recuerda el valor del regalo: <strong>{formatBudget(room.budgetMin, room.budgetMax)}</strong>.
      </p>

      {wishes.map((w, i) => (
        <div className="wish" key={i}>
          <span className="wish-n">Opción {i + 1}</span>
          <input
            value={w.text}
            onChange={(e) => change(i, { text: e.target.value })}
            required={i === 0}
            maxLength={120}
            placeholder={i === 0 ? 'Una ruana, un libro, chocolates…' : 'Otra idea'}
            aria-label={`Opción ${i + 1}`}
          />
          <input
            value={w.note ?? ''}
            onChange={(e) => change(i, { note: e.target.value })}
            maxLength={200}
            placeholder="Detalle: talla, color, marca, dónde se consigue (opcional)"
            aria-label={`Detalle de la opción ${i + 1}`}
          />
          {wishes.length > 1 && (
            <button type="button" className="link danger" onClick={() => setWishes((l) => l.filter((_, j) => j !== i))}>
              Quitar
            </button>
          )}
        </div>
      ))}
      {wishes.length < room.maxOptions && (
        <button type="button" className="btn btn-plain" onClick={() => setWishes((l) => [...l, { text: '', note: '' }])}>
          + Agregar otra opción
        </button>
      )}

      <label>
        Observaciones o indicaciones <span className="optional">(opcional)</span>
        <textarea
          value={observations}
          onChange={(e) => setObservations(e.target.value)}
          maxLength={400}
          rows={3}
          placeholder="Tallas, alergias, colores que no te gustan, cosas que ya tienes…"
        />
      </label>

      <div className="actions">
        {me.ready && (
          <button type="button" className="btn btn-plain" onClick={() => setEditing(false)}>
            Cancelar
          </button>
        )}
        <button className="btn btn-primary btn-big" disabled={busy}>
          {busy ? 'Guardando…' : me.ready ? 'Guardar cambios' : 'Finalizar mi participación'}
        </button>
      </div>
    </form>
  );
}

function WishList({ wishes, observations }: { wishes: Wish[]; observations: string | null }) {
  return (
    <>
      {wishes.length === 0 && <p className="muted">No dejó opciones de regalo. ¡Te toca sorprender!</p>}
      <ol className="wish-list">
        {wishes.map((w, i) => (
          <li key={i}>
            <strong>{w.text}</strong>
            {w.note && <span>{w.note}</span>}
          </li>
        ))}
      </ol>
      {observations && (
        <p className="observations">
          <strong>Observaciones:</strong> {observations}
        </p>
      )}
    </>
  );
}

function OwnerPanel({ room, act }: { room: RoomView; act: Act }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const link = `${window.location.origin}/s/${room.code}`;
  const invite = `🎁 ¡Te invito a jugar al amigo secreto "${room.name}"! Entra aquí, escribe tu nombre y cuéntanos qué quieres de regalo: ${link}`;
  const total = room.participants.length;
  const pending = room.participants.filter((p) => !p.ready).length;
  const missing = Math.max(0, room.minParticipants - total);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copia el enlace:', link);
    }
  }

  async function draw() {
    setBusy(true);
    await act(() => api<RoomView>('POST', `/rooms/${room.code}/draw`));
    setBusy(false);
    setConfirming(false);
  }

  async function removeRoom() {
    if (!window.confirm('¿Eliminar esta sala? Se borrará para todos los participantes.')) return;
    try {
      await api('DELETE', `/rooms/${room.code}`);
      navigate('/salas', { replace: true });
    } catch (e) {
      window.alert((e as Error).message);
    }
  }

  return (
    <div className="card owner">
      <h2>Tu sala está abierta</h2>
      <p className="muted">Comparte el enlace para que tus invitados entren y dejen sus deseos.</p>
      <div className="share">
        <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Enlace de la sala" />
        <button className="btn btn-plain" onClick={copy}>
          {copied ? '¡Copiado!' : 'Copiar'}
        </button>
        <a className="btn btn-whatsapp" href={whatsapp(invite)} target="_blank" rel="noreferrer">
          Enviar por WhatsApp
        </a>
      </div>

      {room.joinDeadline && (
        <p className={room.joinClosed ? 'error' : 'note'} role="status">
          {room.joinClosed
            ? 'La fecha límite ya pasó y no hubo suficientes participantes para sortear. Amplíala desde "Editar" para que puedan entrar más personas.'
            : `⏳ Esta sala se sorteará sola el ${formatDeadline(room.joinDeadline, room.joinDeadlineTime)}. También puedes sortear antes.`}
        </p>
      )}

      <div className="draw-box">
        {missing > 0 ? (
          <p>
            <strong>
              {missing === 1 ? 'Falta 1 participante' : `Faltan ${missing} participantes`} para poder sortear.
            </strong>{' '}
            Se necesitan al menos {room.minParticipants}.
          </p>
        ) : confirming ? (
          <>
            <p>
              <strong>¿Hacemos el sorteo con {total} participantes?</strong> Después no se puede repetir ni podrá
              entrar nadie más.
              {pending > 0 &&
                ` Ojo: ${pending === 1 ? '1 persona aún no ha' : `${pending} personas aún no han`} dejado sus deseos.`}
            </p>
            <div className="actions">
              <button className="btn btn-plain" onClick={() => setConfirming(false)} disabled={busy}>
                Todavía no
              </button>
              <button className="btn btn-primary btn-big" onClick={draw} disabled={busy}>
                {busy ? 'Sorteando…' : 'Sí, sortear ahora'}
              </button>
            </div>
          </>
        ) : (
          <>
            <p>
              <strong>{total} participantes</strong>
              {pending > 0 ? `, ${pending} sin terminar sus deseos.` : ', todos listos.'} Cuando estén todos,
              inicia el juego.
            </p>
            <button className="btn btn-primary btn-big" onClick={() => setConfirming(true)}>
              🎲 Iniciar el sorteo
            </button>
          </>
        )}
      </div>

      <div className="owner-links">
        {room.me ? (
          <button
            className="link"
            onClick={() => {
              if (window.confirm('¿Dejar de participar? Seguirás organizando la sala, pero no entrarás al sorteo.')) {
                act(() => api<RoomView>('DELETE', `/rooms/${room.code}/me`));
              }
            }}
          >
            Solo organizar (no jugar)
          </button>
        ) : (
          <button
            className="link"
            onClick={() =>
              act(async () => {
                const r = await api<{ room: RoomView }>('POST', `/rooms/${room.code}/join`, {
                  firstName: user!.firstName,
                  lastName: user!.lastName,
                });
                return r.room;
              })
            }
          >
            Yo también quiero jugar
          </button>
        )}
        <Link to={`/s/${room.code}/editar`}>Editar datos</Link>
        <button className="link danger" onClick={removeRoom}>
          Eliminar sala
        </button>
      </div>
    </div>
  );
}

const whatsapp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/** Tras el sorteo: avisar al grupo y seguir quién ya abrió su amigo secreto. */
function DrawnOwnerPanel({ room }: { room: RoomView }) {
  const link = `${window.location.origin}/s/${room.code}`;
  const total = room.participants.length;
  const seen = room.participants.filter((p) => p.seen).length;
  const notice = `🎁 ¡Ya se hizo el sorteo de "${room.name}"! Entra con el mismo enlace y descubre a tu amigo secreto (que nadie te vea 🤫): ${link}`;
  const reminder = `👀 Recordatorio de "${room.name}": todavía hay quien no ha visto a su amigo secreto. Entren aquí: ${link}`;

  return (
    <div className="card owner">
      <h2>¡Sorteo hecho! 🎉</h2>
      <p className="muted">
        Avísale al grupo para que cada quien entre a descubrir a su amigo secreto. Tú solo ves quién ya lo abrió,
        no a quién le tocó cada uno.
      </p>
      <div className="draw-box">
        <p>
          <strong>
            {seen} de {total}
          </strong>{' '}
          {seen === total ? 'ya vieron su amigo secreto. ¡Todos listos!' : 'ya vieron su amigo secreto.'}
        </p>
        <a className="btn btn-whatsapp btn-big" href={whatsapp(seen > 0 && seen < total ? reminder : notice)} target="_blank" rel="noreferrer">
          {seen > 0 && seen < total ? 'Recordar por WhatsApp' : 'Avisar por WhatsApp'}
        </a>
      </div>
      <div className="owner-links">
        <Link to={`/s/${room.code}/editar`}>Editar fecha, hora o lugar</Link>
      </div>
    </div>
  );
}

function Participants({ room, act }: { room: RoomView; act: Act }) {
  const canKick = room.isOwner && room.status === 'open';
  return (
    <div className="card">
      <h2>
        Participantes <span className="count">{room.participants.length}</span>
      </h2>
      {room.participants.length === 0 && <p className="muted">Aún no ha entrado nadie. ¡Comparte el enlace!</p>}
      <ul className="people">
        {room.participants.map((p) => (
          <li key={p.id}>
            <span className="avatar" aria-hidden="true">{p.name.charAt(0).toUpperCase()}</span>
            <span className="person-name">
              {p.name}
              {p.isMe && <em> (tú)</em>}
              {p.isOwner && <span className="pill pill-owner">Organiza</span>}
            </span>
            {room.status === 'open' && (
              <span className={`pill ${p.ready ? 'pill-done' : 'pill-open'}`}>{p.ready ? 'Listo' : 'Escribiendo deseos'}</span>
            )}
            {p.seen !== null && (
              <span className={`pill ${p.seen ? 'pill-done' : 'pill-open'}`}>{p.seen ? 'Ya lo vio' : 'Sin ver'}</span>
            )}
            {canKick && !p.isMe && (
              <button
                className="link danger"
                onClick={() => {
                  if (window.confirm(`¿Sacar a ${p.name} de la sala?`)) {
                    act(() => api<RoomView>('DELETE', `/rooms/${room.code}/participants/${p.id}`));
                  }
                }}
              >
                Sacar
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Reveal({ room }: { room: RoomView }) {
  const match = room.match!;
  const key = `amigosecreto.visto.${room.code}`;
  const [open, setOpen] = useState(() => localStorage.getItem(key) === '1');

  function reveal() {
    localStorage.setItem(key, '1');
    // Avisa al servidor para que el organizador sepa que ya lo vio; si falla, no pasa nada.
    api('POST', `/rooms/${room.code}/me/reveal`).catch(() => {});
    setOpen(true);
  }

  if (!open) {
    return (
      <button className="card gift" onClick={reveal}>
        <span className="gift-box" aria-hidden="true">🎁</span>
        <h2>¡Ya se hizo el sorteo!</h2>
        <p>Asegúrate de que nadie esté mirando y toca para descubrir a tu amigo secreto.</p>
        <span className="btn btn-gold btn-big">Descubrir</span>
      </button>
    );
  }

  return (
    <div className="card reveal">
      <p className="eyebrow">{room.me!.firstName}, tu amigo secreto es</p>
      <h2 className="reveal-name">{match.name}</h2>
      <p className="muted">Shhh… es un secreto hasta el día del encuentro. 🤫</p>
      <div className="my-wishes">
        <h3>Esto le gustaría recibir</h3>
        <WishList wishes={match.wishes} observations={match.observations} />
        <p className="budget-line">Valor del regalo: {formatBudget(room.budgetMin, room.budgetMax)}</p>
      </div>
      {room.starterName && (
        <p className="chain">
          🔗 <strong>La cadena de regalos:</strong> el día del encuentro empieza <strong>{room.starterName}</strong>{' '}
          entregando su regalo. Quien lo recibe entrega el siguiente, y así hasta que la cadena vuelve al inicio.
        </p>
      )}
      <button className="link" onClick={() => { localStorage.removeItem(key); setOpen(false); }}>
        Ocultar
      </button>
    </div>
  );
}
