# Demo privada de voz — Autocrédito

Ruta de entrada: /empresa/agentes-ia/autocredito. No publicar materiales ni credenciales.
La página no inicia una llamada automáticamente. El código de invitación es aleatorio,
de uso único; la tabla privada registra su hash, no la identidad de un visitante.

## Activación (administrador autorizado)
1. Mantener el agente privado, con autenticación habilitada; configurar max_duration_seconds ≤ 300 del lado de ElevenLabs. No usar agente público ni reutilizar una clave de otro cliente.
2. Aplicar la migración dedicada en la base de Areté (no TOMA).
3. Configurar las variables **sólo del servidor Vercel**: AUTOCREDITO_ELEVENLABS_API_KEY (clave específica, permisos mínimos), AUTOCREDITO_AGENT_ID, AUTOCREDITO_INVITE_SHA256 (hash del código), AUTOCREDITO_INVITE_EXPIRES_AT (fecha ISO UTC), y AUTOCREDITO_DEMO_ENABLED=true. La URL de Supabase y su service role ya pertenecen al servidor de Areté.
4. Generar un código aleatorio (32 bytes base64url) y su hash SHA-256 en un entorno privado. Enviar únicamente la URL pública de entrada y el código a la persona invitada. Nunca usar el código como parámetro de URL ni incluirlo en repositorio o logs.
5. La llamada utiliza signed URL con include_conversation_id=true (firma no reutilizable; ventana del proveedor de 15 minutos); la página desconecta a los cinco minutos y el proveedor debe imponer su máximo. No iniciar otra llamada tras canje. Si falla la conexión luego del canje, emitir un código distinto explícitamente.
6. Para desactivar al terminar, borrar / deshabilitar la variable de activación y redeploy.

Fuentes: https://elevenlabs.io/docs/api-reference/conversations/get-signed-url y
https://elevenlabs.io/docs/eleven-agents/customization/authentication.
