# Amigo Secreto

App para organizar juegos de amigo secreto: el organizador crea una sala, comparte el enlace por
WhatsApp, cada invitado deja sus deseos y el organizador inicia el sorteo.

- `api/` — NestJS + SQLite (un solo archivo de base de datos, sin servicios externos).
- `web/` — React + Vite. En producción lo sirve el mismo proceso del API.

## Desarrollo

Requiere Node 20 o superior.

```bash
npm run setup   # instala dependencias (raíz, api y web)
npm run dev     # API en :3000 y web en http://localhost:5173
npm test        # pruebas del sorteo
```

## Cómo funciona

- **Cuentas e invitados.** Quien entra por un enlace solo escribe nombre y apellido: queda como
  *invitado*, con la sesión guardada en su dispositivo. Cuando crea su cuenta (correo y contraseña)
  ese mismo usuario se convierte en cuenta y conserva sus salas; desde ahí puede abrir las suyas.
- **Recuperar contraseña.** Sin correos: al registrarse se elige una pregunta de seguridad; con el
  correo y la respuesta se cambia la contraseña. Tras 5 respuestas erradas la recuperación de esa
  cuenta se bloquea 15 minutos.
- **Sorteo.** Se baraja la lista con el generador criptográfico del sistema y cada persona le
  regala a la siguiente, cerrando el círculo (`api/src/rooms/draw.ts`). Es una sola cadena: nadie
  se saca a sí mismo y la entrega va de uno en uno sin cortarse. Mínimo 3 participantes.
- **Secreto.** El API solo le devuelve a cada participante su propio amigo secreto; el organizador
  no puede ver las parejas. El sorteo no se puede repetir.

## Variables de entorno (API)

| Variable     | Para qué                                            | Por defecto                 |
| ------------ | --------------------------------------------------- | --------------------------- |
| `JWT_SECRET` | Firma de las sesiones. **Obligatoria en producción** | —                           |
| `NODE_ENV`   | Poner `production` en el servidor                   | —                           |
| `PORT`       | Puerto HTTP                                         | `3000`                      |
| `DB_PATH`    | Archivo SQLite                                      | `api/data/amigosecreto.db`  |

## Despliegue en AWS (una instancia EC2 pequeña)

Todo corre en un solo proceso Node (~80 MB de RAM), así que basta una `t3.micro`/`t4g.micro`.

1. Crear la instancia con Amazon Linux 2023 y abrir los puertos 22, 80 y 443 en el grupo de seguridad.
2. En la instancia:

   ```bash
   sudo dnf install -y nodejs20 git
   git clone <tu-repositorio> amigosecreto && cd amigosecreto
   npm run setup && npm run build
   ```

   Si la compilación se queda sin memoria en una instancia de 1 GB, compila en tu equipo y sube
   `api/dist` y `web/dist`, o agrega 1 GB de swap.
3. Crear el servicio `/etc/systemd/system/amigosecreto.service`:

   ```ini
   [Unit]
   Description=Amigo Secreto
   After=network.target

   [Service]
   User=ec2-user
   WorkingDirectory=/home/ec2-user/amigosecreto/api
   Environment=NODE_ENV=production
   Environment=PORT=3000
   Environment=JWT_SECRET=<pega aquí el resultado de: openssl rand -hex 32>
   ExecStart=/usr/bin/node dist/main.js
   Restart=always

   [Install]
   WantedBy=multi-user.target
   ```

   ```bash
   sudo systemctl enable --now amigosecreto
   ```
4. HTTPS: apunta tu dominio a la IP de la instancia e instala [Caddy](https://caddyserver.com)
   como proxy; saca el certificado solo. `/etc/caddy/Caddyfile`:

   ```
   tudominio.com {
       reverse_proxy localhost:3000
   }
   ```
5. Copia de seguridad: todo está en `api/data/amigosecreto.db`. Un cron diario con
   `sqlite3 amigosecreto.db ".backup copia.db"` y subirlo a S3 es suficiente.
