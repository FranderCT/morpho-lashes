# Conector MCP Morpho → Claude (móvil / web / Desktop)

Morpho expone un servidor MCP remoto en `https://<tu-dominio>/api/mcp` para que Claude gestione citas, servicios y usuarios **con los permisos del role** de la cuenta Morpho que autoriza el conector.

## Requisitos

- App desplegada en HTTPS puerto 443 (`APP_URL` apunta a esa URL pública).
- Migración OAuth aplicada (`oauth_clients`, `oauth_auth_codes`, `oauth_refresh_tokens`).
- Cuenta Claude con custom connectors (Free: 1 conector; Pro/Max/etc. sin ese límite).

## Conectar desde Claude

Desde el panel: **Dashboard → Claude** (`/dashboard/claude`) copia la URL y abre los conectores.

O manualmente:

1. En [claude.ai](https://claude.ai) ve a **Customize → Connectors → Add custom connector**.
2. Nombre: `Morpho Lash`.
3. URL: `https://<tu-dominio>/api/mcp`.
4. Autenticación: iniciar sesión (OAuth). Claude registrará el cliente por DCR y abrirá la pantalla de Morpho.
5. Inicia sesión (Google o correo) y pulsa **Autorizar**.
6. El conector aparece también en la app de Claude para iOS/Android.

Claude se conecta desde la nube de Anthropic (no desde el teléfono). `localhost` no funciona salvo un túnel HTTPS público.

## Permisos por role

| Role | Tools |
|------|--------|
| `CLIENT` | `whoami`, `list_public_services`, `list_available_slots`, `book_slot`, `list_my_appointments` |
| `ADMIN` | + citas y servicios (crear/editar/borrar/confirmar/liberar, `import_schedule`) |
| `SUPER_ADMIN` | + usuarios (`list_users`, `create_user`, `update_user`, `delete_user`) |

La subida de imágenes de servicio sigue en el dashboard web (v1).

## Probar en local

```bash
pnpm dlx @modelcontextprotocol/inspector@latest --server-url http://localhost:3000/api/mcp --transport http
```

Sin Bearer verás `401` y el challenge OAuth. Para una prueba end-to-end con Claude, publica un preview/producción con `APP_URL` correcto.

## Endpoints OAuth

| Ruta | Uso |
|------|-----|
| `/.well-known/oauth-authorization-server` | Metadata del authorization server |
| `/.well-known/oauth-protected-resource` | Metadata del resource MCP |
| `/api/oauth/register` | Dynamic Client Registration |
| `/mcp/oauth/authorize` | Login + consentimiento |
| `/api/oauth/token` | `authorization_code` y `refresh_token` |
| `/api/mcp` | MCP Streamable HTTP |
