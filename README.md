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

## Despliegue en AWS

Todo corre en un solo proceso Node (~80 MB de RAM) en una instancia pequeña. La plantilla
`infra/aws.yml` (CloudFormation) crea el grupo de seguridad, la instancia, una IP fija, CloudFront y deja la
app instalada y corriendo detrás de Caddy.

Requisitos: [AWS CLI](https://aws.amazon.com/cli/) configurado (`aws configure`) y una VPC por
defecto en la región.

```powershell
.\infra\desplegar.ps1                                   # HTTPS con dirección xxxx.cloudfront.net
.\infra\desplegar.ps1 -Dominio amigosecreto.midominio.com   # HTTPS con tu dominio
```

Opciones: `-Region` (por defecto `us-east-1`), `-Tipo` (`t3.micro`), `-Llave` (par de llaves
para SSH; sin ella se entra con Session Manager) y `-SinRol` (no crea el rol de Session Manager; úsalo con `-Llave` si tu usuario de AWS no puede crear roles IAM). Al terminar muestra la IP y la dirección; la
instancia tarda unos 5-10 minutos más en instalar y compilar.

- **Sin dominio:** la plantilla crea una distribución de CloudFront y la app queda en
  `https://xxxx.cloudfront.net` (HTTPS gratis). La instancia solo acepta tráfico de CloudFront.
- **Dominio propio:** primero despliega sin dominio, crea un registro A de tu dominio hacia la IP que
  muestra y vuelve a ejecutar con `-Dominio`. Ojo: cambiar el dominio reemplaza la instancia, así
  que hazlo antes de tener datos reales (o respalda la base antes).
- **Entrar a la instancia:** el comando `aws ssm start-session ...` que muestra el despliegue.
- **Ver la instalación:** `sudo cat /var/log/amigosecreto-setup.log` (termina en `LISTO`).
- **Publicar cambios:** sube a GitHub y en la instancia ejecuta `sudo amigosecreto-update`.
- **Datos:** `/var/lib/amigosecreto/amigosecreto.db`. No hay copia de seguridad automática:
  programa instantáneas del disco (EBS) o copia ese archivo a S3.
- **Borrar todo:** `aws cloudformation delete-stack --stack-name amigo-secreto --region us-east-1`
  (elimina también la base de datos).
