import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, RoomInput, RoomView } from '../api';
import { formatMoney, today } from '../format';

const BUDGETS: [number, number][] = [
  [10000, 20000],
  [20000, 40000],
  [40000, 70000],
  [70000, 120000],
];

/** Crear sala (/salas/nueva) o editarla (/s/:code/editar). */
export function RoomFormPage() {
  const { code } = useParams();
  const editing = !!code;
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [place, setPlace] = useState('');
  const [joinDeadline, setJoinDeadline] = useState('');
  const [joinDeadlineTime, setJoinDeadlineTime] = useState('');
  const [budgetMin, setBudgetMin] = useState('20000');
  const [budgetMax, setBudgetMax] = useState('40000');
  const [maxOptions, setMaxOptions] = useState(3);
  const [ownerParticipates, setOwnerParticipates] = useState(true);
  const [drawn, setDrawn] = useState(false);
  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!code) return;
    api<RoomView>('GET', `/rooms/${code}`)
      .then((r) => {
        if (!r.isOwner) return navigate(`/s/${code}`, { replace: true });
        setName(r.name);
        setMessage(r.message ?? '');
        setEventDate(r.eventDate);
        setEventTime(r.eventTime ?? '');
        setPlace(r.place ?? '');
        setJoinDeadline(r.joinDeadline ?? '');
        setJoinDeadlineTime(r.joinDeadlineTime ?? '');
        setBudgetMin(String(r.budgetMin));
        setBudgetMax(String(r.budgetMax));
        setMaxOptions(r.maxOptions);
        setDrawn(r.status === 'drawn');
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [code, navigate]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const min = Number(budgetMin);
    const max = Number(budgetMax);
    if (max < min) return setError('El valor máximo del regalo no puede ser menor que el mínimo');
    if (joinDeadline && joinDeadline > eventDate) {
      return setError('La fecha límite del sorteo no puede ser después del encuentro');
    }
    const body: RoomInput = {
      name,
      message,
      eventDate,
      eventTime,
      place,
      budgetMin: min,
      budgetMax: max,
      maxOptions,
      joinDeadline,
      joinDeadlineTime: joinDeadline ? joinDeadlineTime : '',
      ...(editing ? {} : { ownerParticipates }),
    };
    setBusy(true);
    try {
      const room = await api<RoomView>(editing ? 'PUT' : 'POST', editing ? `/rooms/${code}` : '/rooms', body);
      navigate(`/s/${room.code}`, { replace: editing });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (loading) return <p className="center muted">Cargando…</p>;

  return (
    <section className="wrap narrow">
      <form className="card form" onSubmit={submit}>
        <h1>{editing ? 'Editar sala' : 'Nueva sala'}</h1>
        <p className="muted">
          {editing
            ? 'Los participantes verán los cambios al instante.'
            : 'Cuéntales a tus invitados cómo será el juego. Después podrás cambiar estos datos.'}
        </p>

        <label>
          Nombre de la sala
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={3}
            maxLength={80}
            placeholder="Amigo secreto de la familia"
          />
        </label>
        <label>
          Mensaje para los invitados <span className="optional">(opcional)</span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Nos vemos después de la novena. ¡Traigan buñuelos!"
          />
        </label>

        <div className="row-2">
          <label>
            Fecha del encuentro
            <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required min={editing ? undefined : today()} />
          </label>
          <label>
            Hora <span className="optional">(opcional)</span>
            <input type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
          </label>
        </div>
        <label>
          Lugar <span className="optional">(opcional)</span>
          <input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={160} placeholder="Casa de la abuela" />
        </label>

        {!drawn && (
          <fieldset>
            <legend>
              Sorteo automático <span className="optional">(opcional)</span>
            </legend>
            <div className="row-2">
              <label>
                Fecha límite
                <input type="date" value={joinDeadline} onChange={(e) => setJoinDeadline(e.target.value)} min={today()} max={eventDate || undefined} />
              </label>
              <label>
                Hora límite
                <input type="time" value={joinDeadlineTime} onChange={(e) => setJoinDeadlineTime(e.target.value)} disabled={!joinDeadline} />
              </label>
            </div>
            <p className="muted">
              Al llegar esa fecha y hora se cierran las inscripciones y la sala se sortea sola (si hay al menos 3
              participantes). Sin hora, se sortea al terminar ese día. Si la dejas vacía, el sorteo lo inicias tú.
            </p>
          </fieldset>
        )}

        <fieldset disabled={drawn}>
          <legend>Valor del regalo</legend>
          <div className="chips">
            {BUDGETS.map(([min, max]) => (
              <button
                type="button"
                key={min}
                className={`chip ${budgetMin === String(min) && budgetMax === String(max) ? 'chip-on' : ''}`}
                onClick={() => {
                  setBudgetMin(String(min));
                  setBudgetMax(String(max));
                }}
              >
                {formatMoney(min)} – {formatMoney(max)}
              </button>
            ))}
          </div>
          <div className="row-2">
            <label>
              Desde (COP)
              <input type="number" inputMode="numeric" min={0} step={1000} value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} required />
            </label>
            <label>
              Hasta (COP)
              <input type="number" inputMode="numeric" min={0} step={1000} value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} required />
            </label>
          </div>
        </fieldset>

        <fieldset disabled={drawn}>
          <legend>¿Cuántas opciones de regalo puede sugerir cada persona?</legend>
          <div className="chips">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} className={`chip ${maxOptions === n ? 'chip-on' : ''}`} onClick={() => setMaxOptions(n)}>
                {n === 1 ? 'Solo 1' : `Hasta ${n}`}
              </button>
            ))}
          </div>
        </fieldset>
        {drawn && <p className="note">El sorteo ya se hizo: el valor y las opciones de regalo no se pueden cambiar.</p>}

        {!editing && (
          <label className="check">
            <input type="checkbox" checked={ownerParticipates} onChange={(e) => setOwnerParticipates(e.target.checked)} />
            <span>
              <strong>Yo también juego</strong>
              <small>Desmárcalo si solo vas a organizar. Podrás cambiarlo antes del sorteo.</small>
            </span>
          </label>
        )}

        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <Link to={editing ? `/s/${code}` : '/salas'} className="btn btn-plain">
            Cancelar
          </Link>
          <button className="btn btn-primary btn-big" disabled={busy}>
            {busy ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear sala'}
          </button>
        </div>
      </form>
    </section>
  );
}
