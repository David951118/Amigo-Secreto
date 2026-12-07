import { PORTFOLIO_URL } from '../contact';

export function PrivacyPage() {
  const contact = (
    <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer">
      la página del creador
    </a>
  );

  return (
    <section className="wrap narrow">
      <article className="card legal">
        <h1>Privacidad y términos</h1>
        <p className="muted">Última actualización: diciembre de 2026.</p>

        <h2>Qué datos guardamos</h2>
        <ul>
          <li>
            <strong>Si entras por un enlace de invitación:</strong> el nombre y el apellido que escribes, las opciones
            de regalo y las observaciones que dejas.
          </li>
          <li>
            <strong>Si creas una cuenta:</strong> además, tu correo, tu contraseña y la respuesta a tu pregunta de
            seguridad. La contraseña y la respuesta se guardan cifradas: nadie puede leerlas, ni siquiera nosotros.
          </li>
          <li>
            <strong>Si organizas una sala:</strong> el nombre de la sala, el mensaje, la fecha, la hora, el lugar y el
            valor de los regalos.
          </li>
        </ul>
        <p>
          Tu sesión se guarda en tu propio dispositivo para que no tengas que ingresar cada vez. No usamos publicidad
          ni herramientas de seguimiento.
        </p>

        <h2>Para qué los usamos</h2>
        <p>
          Solo para que el juego funcione: mostrarte tus salas, hacer el sorteo y contarle a tu amigo secreto qué te
          gustaría recibir. No vendemos ni compartimos tus datos con terceros, y no te enviamos correos.
        </p>

        <h2>Quién ve qué</h2>
        <ul>
          <li>Quien tenga el enlace de una sala ve los datos del encuentro.</li>
          <li>Los participantes y el organizador ven los nombres de quienes están en la sala.</li>
          <li>
            Tus opciones de regalo y tus observaciones solo las ve la persona a la que le tocaste en el sorteo.
          </li>
          <li>
            El organizador ve quién ya abrió su amigo secreto, pero <strong>no</strong> a quién le tocó cada uno.
          </li>
        </ul>

        <h2>Tus derechos</h2>
        <p>
          Puedes conocer, actualizar, corregir o pedir que se eliminen tus datos en cualquier momento, como lo
          establece la ley colombiana de protección de datos personales (Ley 1581 de 2012). Tu contraseña y tu
          pregunta de seguridad las cambias desde «Mi cuenta». Para eliminar tu cuenta o tus datos, escríbenos desde{' '}
          {contact}. Cuando un organizador elimina una sala, se borran también las participaciones y los deseos de esa
          sala.
        </p>

        <h2>Términos de uso</h2>
        <ul>
          <li>
            La aplicación es gratuita y se ofrece tal como está, sin garantías. Hacemos lo posible por mantenerla
            disponible, pero puede fallar o cambiar.
          </li>
          <li>Los aportes son voluntarios y no dan derecho a servicios adicionales.</li>
          <li>
            Úsala con respeto: no escribas datos de otras personas sin su permiso ni contenido ofensivo. Podemos
            eliminar salas o cuentas que hagan mal uso.
          </li>
          <li>Si eres menor de edad, úsala con el permiso de un adulto responsable.</li>
          <li>
            Cuida tu contraseña y tu respuesta de seguridad: quien las conozca puede entrar a tu cuenta.
          </li>
        </ul>

        <h2>Contacto</h2>
        <p>Dudas, sugerencias o solicitudes sobre tus datos: {contact}.</p>
      </article>
    </section>
  );
}
