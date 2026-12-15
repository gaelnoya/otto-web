# Otto Personal OS · web

- `web/`: la web lista para publicar (otto.gaelnoya.com). Cada cambio aquí se publica solo con GitHub Actions.
- `app/`: el código fuente de la app.
- `servidor-nube/`: el servidor de sincronización cifrada y de conexión con el banco (Cloudflare Worker «otto-sync»).

No hay contraseñas ni claves en este repositorio: las claves viven como secretos en GitHub y en Cloudflare.
