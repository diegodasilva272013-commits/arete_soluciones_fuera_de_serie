# Demo privada de voz — Autocrédito

Ruta de entrada: /empresa/agentes-ia/autocredito. No publicar materiales ni credenciales.
La página no inicia una llamada automáticamente. El código de invitación es aleatorio,
de uso único; un bucket exclusivamente privado registra su hash, no la identidad del visitante.

## Activación (administrador autorizado)

1. Mantener el agente privado, con autenticación habilitada; configurar max_duration_seconds ≤ 300 del lado de ElevenLabs. No usar agente público ni reutilizar clave de otro cliente.
2. Configurar variables **sólo del servidor Vercel**: AUTOCREDITO_ELEVENLABS_API_KEY (clave específica, permisos mínimos), AUTOCREDITO_AGENT_ID, AUTOCREDITO_INVITE_SHA256 (hash del código), AUTOCREDITO_INVITE_EXPIRES_AT (fecha ISO UTC). URL de Supabase y service role ya pertenecen al servidor de Areté.
3. Generar código de 32 bytes base64url y su hash SHA-256 en un entorno privado.
4. En una primera publicación, mantener AUTOCREDITO_DEMO_ENABLED sin activar y establecer AUTOCREDITO_DEMO_SETUP=true. Enviar POST JSON con el código y probe=true a /api/demo/autocredito/session, con Origin exacto del dominio. La prueba crea únicamente el bucket privado dedicado autocredito-demo-invites, verifica privacidad y dos altas concurrentes sin overwrite, con una única alta y una duplicada; elimina sólo su propio objeto sintético. También genera y descarta una firma de uso único del agente dedicado para comprobar la API key: no conecta ni invoca voz, no canjea el código.
5. Si y sólo si la respuesta confirma privateBucket:true, publicReadBlocked:true, success:1, duplicate:1, syntheticTestRemoved:true, providerReady:true, deshabilitar SETUP y activar DEMO_ENABLED=true, desplegar de nuevo. Verificar acceso sin código rechazado y página correcta. Enviar únicamente la URL pública y el código a la persona invitada. Nunca incluir el código en una URL, repositorio o logs.
6. La llamada utiliza signed URL con include_conversation_id=true (firma no reutilizable; ventana del proveedor de 15 minutos); la página desconecta a los cinco minutos y el proveedor impone su máximo. No iniciar otra llamada tras canje. Si falla conexión luego del canje, emitir código distinto explícitamente. No se elimina el registro de canje.
7. Para desactivar al terminar, deshabilitar la variable de activación y redeploy.

Fuentes: https://elevenlabs.io/docs/api-reference/conversations/get-signed-url y
https://elevenlabs.io/docs/eleven-agents/customization/authentication.

## Suspensión temporal de otras demos
ARETE_OTHER_VOICE_DEMOS_ENABLED sólo se habilita con `true`. Por defecto se bloquean widgets y demostraciones públicas de voz. Las integraciones externas y agentes internos autenticados CJNOA/Frecuencia, ni los flujos operativos de telefonía Providus no se modifican. Los enlaces históricos a agentes públicos del proveedor no pueden revocarse desde esta web; requieren gestión separada de esos agentes.

## Contingencia temporal con Supabase restringido
Si Storage de Areté no está disponible, mantener DEMO_ENABLED=false, DEMO_SETUP=false y activar AUTOCREDITO_FALLBACK_ENABLED=true más AUTOCREDITO_FALLBACK_SECRET (32 bytes aleatorios base64url, secreto de servidor). El operador conserva su código original (hash en AUTOCREDITO_INVITE_SHA256) y no lo comparte. POST {action:"mint",code:codigoOperador} genera una sola URL firmada con include_conversation_id=true, la cifra con AES-256-GCM y entrega una cápsula AC1 válida por hasta 14 minutos; no comienza una conversación. Entregar exclusivamente dicha cápsula o URL de la página con fragmento #invite=... al invitado. La página rellena y elimina el fragmento, sin llamada ni canje hasta el botón. Cada presentación de la cápsula al servidor descifra exactamente la misma firma; jamás genera otra ni comparte la clave. El proveedor impone uso único de esa firma. Dependencia: límite máximo 300s en proveedor, una llamada/día y concurrencia uno. No existe registro persistente de canje en Areté en este modo; no emitir otra cápsula real mientras haya una vigente. No escribir URL firmada, cápsula ni código operador en logs o repo. Desactivar el fallback tras la demostración.