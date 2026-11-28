# Conector MCP Morpho → Claude (móvil / web / Desktop)

Morpho expone un servidor MCP remoto en `https://<tu-dominio>/api/mcp` para que Claude gestione citas, servicios y usuarios **con los permisos del role** de la cuenta Morpho que autoriza el conector.

## Requisitos

- App desplegada en HTTPS puerto 443 (`APP_URL` apunta a esa URL pública).
- Migración OAuth aplicada (`oauth_clients`, `oauth_auth_codes`, `oauth_refresh_tokens`).
- Cuenta Claude con custom connectors (Free: 1 conector; Pro/Max/etc. sin ese límite).

## Conectar desde Claude

Desde el panel: **Dashboard → Claude** → **Conectar con Claude**.

Ese botón usa el install link oficial de Anthropic (nombre + URL del MCP ya rellenados):

```text
https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Morpho%20Lash&connectorUrl=<URL_ENCODED>
```

Solo falta confirmar en Claude, iniciar sesión Morpho y autorizar. El conector también aparece en iOS/Android.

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
