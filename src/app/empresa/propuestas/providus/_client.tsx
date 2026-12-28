'use client';

import { useOtherVoiceDemosAllowed, confirmOtherVoiceDemoAllowed } from '@/hooks/use-other-voice-demos-allowed';


import { useState, useTransition, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { RevealObserver } from '@/components/reveal/RevealObserver';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Conversation } from '@11labs/client';
import { ArrowRight, ChevronDown, Check, X, Mic, Zap, Database, Radio, Volume2, VolumeX, BellRing, Maximize, Minimize, Wallet, Store, SlidersHorizontal } from 'lucide-react';
import { checkPassword, notifyAcceptance } from './actions';
import { waUrl } from '../../_content';
import AnimatedGradient from '@/components/ui/animated-gradient';
import dynamic from 'next/dynamic';

// El <Canvas> de @react-three/fiber (WebGL) no se comporta igual en el
// servidor que en el cliente. Renderizarlo vía SSR normal generaba un
// mismatch de hidratación (React error #418/423/425 en producción) que
// podía dejar rota la hidratación de TODO el árbol de la página —
// incluido el chequeo de "isMobile" de ContainerScroll/ElasticSolucion,
// que entonces nunca se corregía y quedaba mostrando el layout de
// escritorio en pantallas angostas (PC con ventana chica o celular).
// ssr:false evita que el servidor mande ningún markup del Canvas: el
// cliente lo monta de cero, sin nada que "hidratar" en discordancia.
const VolumetricStudio = dynamic(
  () => import('@/components/ui/volumetric-studio').then(m => m.VolumetricStudio),
  { ssr: false }
);
import { ContainerScroll } from '@/components/ui/container-scroll-animation';
import s from '../../corp.module.css';

// ── Estilos locales (responsive) ────────────────────────────────────────────
const LOCAL_CSS = `
@keyframes propShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}
.pvGrid2{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start}
.pvSplitTight{display:grid;grid-template-columns:1fr 1fr;gap:2px}
@keyframes pvPulse{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:.9;transform:scale(1.25)}}
.pvPulse{animation:pvPulse 2.4s ease-in-out infinite}
.pvHoverRow{border-left:2px solid transparent;transition:border-color .2s,background .2s}
.pvHoverRow:hover{border-left-color:#2F7BF6;background:rgba(47,123,246,.03)}
@media (max-width:1100px){ .p-grid5 { grid-template-columns: 1fr !important; } }
.pvGrid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:1px;background:transparent}
.pvGrid3 > *{box-shadow:0 0 0 1px rgba(242,239,233,.12)}
.pv-hero-spacer{height:120px}
.pv-hero-spacer-bottom{height:140px}
@media (max-width: 768px) {
  .pv-hero-spacer { height: 340px; }
  .pv-hero-spacer-bottom { height: 160px; }
  .p-nav { overflow-x: auto !important; flex-wrap: nowrap !important; -webkit-overflow-scrolling: touch; scrollbar-width: none; padding: 0 12px !important; }
  .p-nav::-webkit-scrollbar { display: none; }
  .p-nav-fade { display: block !important; }
  .p-grid2, .pvGrid2 { grid-template-columns: 1fr !important; height: auto !important; gap: 20px !important; }
  .pvSplitTight { grid-template-columns: 1fr !important; gap: 1px !important; }
  .p-pad { padding: 28px 20px !important; }
  .p-inv-pad { padding: 36px 20px !important; }
  .p-grid5 { grid-template-columns: 1fr !important; }
  .pvGrid3 { grid-template-columns: 1fr !important; }
  .p-cmp-row { grid-template-columns: 1fr !important; }
  .p-cmp-row > div:first-child { border-bottom: 1px solid var(--linea); }
  .p-cmp-head { grid-template-columns: 1fr !important; }
  .p-nec-pad { padding: 16px 14px !important; }
  .p-hero-metrics { max-width: 100% !important; margin-left: 0 !important; margin-right: 0 !important; }
}
.pvBleed{margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw);padding-left:max(24px,calc(50vw - 640px));padding-right:max(24px,calc(50vw - 640px))}
.pvClub{display:grid;grid-template-columns:1fr minmax(320px,370px);gap:60px;align-items:center}
@keyframes pvClubIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.pvClubScreen{animation:pvClubIn .34s cubic-bezier(.16,.84,.28,1)}
@media (max-width:900px){.pvClub{grid-template-columns:1fr;gap:34px}.pvBleed{padding-left:20px;padding-right:20px}}
`;

// ── Password gate ─────────────────────────────────────────────────────────────
function PasswordGate() {
  const [pwd, setPwd]     = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [pending, start]  = useTransition();
  const router            = useRouter();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await checkPassword(pwd);
      if (res.ok) { router.refresh(); }
      else { setError(true); setShake(true); setPwd(''); setTimeout(() => setShake(false), 500); }
    });
  };

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', position: 'relative', overflow: 'hidden', isolation: 'isolate' }}>
      <AnimatedGradient config={{ preset: 'Prism' }} />
      <div style={{
        position: 'relative', zIndex: 1, width: '100%', maxWidth: 420,
        background: 'rgba(5,5,5,0.92)', border: '1px solid var(--linea)',
        padding: '52px 44px', backdropFilter: 'blur(24px)',
        clipPath: 'polygon(20px 0,100% 0,100% calc(100% - 20px),calc(100% - 20px) 100%,0 100%,0 20px)',
        animation: shake ? 'propShake 0.4s ease' : 'none',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <Image src="/LOGO_ARETE.png" alt="Areté" width={160} height={46} style={{ height: 36, width: 'auto', objectFit: 'contain', margin: '0 auto 20px' }} priority />
          <p className={s.kickerLabel} style={{ marginBottom: 8 }}>Propuesta técnica confidencial</p>
          <h1 style={{ margin: 0, fontFamily: 'var(--f-display), Montserrat, sans-serif', fontSize: 22, fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--hueso)' }}>Providus S.A.</h1>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: 10, fontWeight: 500, color: 'var(--ceniza)', letterSpacing: '0.26em', textTransform: 'uppercase', fontFamily: 'var(--f-mono), monospace' }}>Clave de acceso</label>
          <input type="password" value={pwd} onChange={e => { setPwd(e.target.value); setError(false); }} placeholder="••••••••" required autoFocus
            style={{ display: 'block', width: '100%', boxSizing: 'border-box', padding: '15px 18px', background: 'rgba(242,239,233,0.03)', border: `1px solid ${error ? 'rgba(239,68,68,0.5)' : 'var(--linea)'}`, color: 'var(--hueso)', fontSize: 16, outline: 'none', fontFamily: 'inherit', letterSpacing: '0.1em', transition: 'border-color 0.2s' }} />
          {error && <p style={{ margin: 0, fontSize: 12, color: 'rgba(239,68,68,0.85)', fontFamily: 'var(--f-mono), monospace' }}>Clave incorrecta. Revisá con el equipo de Areté.</p>}
          <button type="submit" disabled={pending || !pwd} className={s.btnPrimary} style={{ marginTop: 12, justifyContent: 'center', opacity: !pwd ? 0.45 : 1, cursor: pending ? 'wait' : !pwd ? 'default' : 'pointer' }}>
            {pending ? 'Verificando…' : 'Ver propuesta'}{!pending && <ArrowRight size={13} />}
          </button>
        </form>
      </div>
      <style>{`@keyframes propShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}`}</style>
    </div>
  );
}

// ── DATA ──────────────────────────────────────────────────────────────────────
const COMPARACION: { antes: string; despues: string }[] = [
  { antes: 'El voucher de papel viaja del evento a la oficina en un bolso o un auto', despues: 'El registro llega a la oficina en el momento en que la persona se inscribe' },
  { antes: 'Alguien transcribe los vouchers a mano, con errores de lectura', despues: 'No hay carga: el dato se validó al escribirse y ya está en el sistema' },
  { antes: 'Vouchers que se traspapelan, se mojan o nunca se llaman — y nadie se entera', despues: 'Ningún registro se pierde y se ve cuál sigue sin trabajar' },
  { antes: 'El reparto a vendedores es manual y sin criterio registrado', despues: 'Asignación automática por zona, provincia, región o reparto parejo' },
  { antes: 'Nadie sabe cuánto tarda un vendedor en llamar', despues: 'El tiempo se cronometra y, vencido el plazo, el contacto se reasigna solo' },
  { antes: 'No se puede responder qué evento rindió más ni por qué se pierde una venta', despues: 'Embudo completo por evento, promotora, agencia y vendedor, con motivos' },
  { antes: 'La conversación termina en el celular personal del vendedor', despues: 'La cartera y el historial quedan en la empresa, reasignables' },
  { antes: 'Hojas con nombre, dirección y teléfono circulando sin control', despues: 'Datos cifrados, acceso por rol y auditoría que nadie puede borrar' },
];

const CARAS = [
  { icon: Radio,    t: 'App móvil',    q: 'Promotoras en los eventos',  d: 'Carga sin señal, foto, consentimiento y envío automático.' },
  { icon: Database, t: 'Panel web',    q: 'Administración y ventas',    d: 'Cada rol ve exclusivamente su alcance.' },
  { icon: Zap,      t: 'Agente de IA', q: 'Los interesados, 24 horas',  d: 'Atiende, califica, propone y cierra.' },
  { icon: Wallet,   t: 'App del cliente', q: 'Clientes y comercios adheridos', d: 'La misma app, en modo cliente o en modo comercio según quién entra.' },
  { icon: BellRing, t: 'Dirección',    q: 'Los dueños, sin entrar a nada', d: 'Indicadores del negocio y alertas que los buscan a ustedes.' },
];

const TABS_M1 = [
  {
    id: 'nucleo', label: '3.1 Núcleo',
    intro: 'La base sobre la que se apoya todo lo demás. No se ve, pero es lo que hace que esto sea un sistema y no tres herramientas conectadas.',
    items: [
      'Base de datos única: una ficha por persona, con toda su historia en una sola línea de tiempo.',
      'Identidad y permisos: cada usuario tiene un rol, y el rol define qué puede ver y qué puede hacer.',
      'Auditoría inmutable: quién, qué, cuándo, desde qué IP y dispositivo, con el valor anterior y el nuevo.',
      'Motor de reglas: decide a qué vendedor va cada contacto y qué se dispara en cada momento.',
      'Capa de canales: correo, Instagram y WhatsApp enchufados al mismo sistema de mensajes.',
    ],
    tech: 'NestJS + PostgreSQL · TLS · cifrado en reposo y a nivel campo · control de acceso por roles (RBAC) · auditoría append-only encadenada · backups cifrados · monitoreo.',
  },
  {
    id: 'campo', label: '3.2 App de campo',
    intro: 'Aplicación instalada en las tablets y celulares que llevan las promotoras. Reemplaza el voucher de papel.',
    items: [
      'Login por promotora: cada registro queda asociado a una persona, un evento, un dispositivo y un horario.',
      'Formulario configurable: nombre, dirección, teléfono, correo e Instagram. Los campos los define Providus desde el panel.',
      'Validación al cargar: avisa en el momento si falta un campo o si un teléfono tiene formato incorrecto.',
      'Foto del participante con la promotora, con marco de marca de Providus.',
      'Consentimiento firmado con el dedo, para el uso de datos y de imagen.',
      'Funciona sin señal: guarda los registros cifrados y los envía solos al recuperar la conexión.',
      'Autoregistro por QR: el propio interesado se carga desde su celular cuando hay más gente de la que se puede atender de a una.',
    ],
    tech: 'React Native (Android e iOS) · base local cifrada AES-256 con SQLCipher · claves en Keystore y Keychain · cola de sincronización con reintentos · enrolamiento y revocación remota de dispositivos.',
  },
  {
    id: 'envios', label: '3.3 Envíos',
    intro: 'Al terminar la carga, la persona recibe su foto y el mensaje de bienvenida de Providus, con la información de la empresa.',
    items: [
      'Por correo: siempre y automático. Sale al tocar enviar, con la foto adjunta, sin que la persona haga nada.',
      'Por Instagram: la tablet muestra un código. Al escanearlo se abre el chat de Providus con el mensaje ya escrito.',
      'La persona toca enviar y recibe la foto al instante, a cualquier hora, sin nadie del otro lado.',
      'Beneficio adicional: para escribir, entra al perfil de Providus. La cuenta gana visibilidad en cada evento, sin pauta.',
    ],
    tech: 'Instagram no permite que una empresa inicie una conversación con quien nunca le escribió; sí permite responder con imágenes dentro de las 24 h posteriores a su mensaje. Por eso el circuito está diseñado para que sea la persona quien escribe primero, con un solo toque.',
  },
  {
    id: 'operaciones', label: '3.4 Operaciones',
    intro: 'El panel web desde donde la oficina administra todo el sistema.',
    items: [
      'Registros en tiempo real: la oficina ve entrar los datos mientras el evento ocurre.',
      'Bandeja central de interesados: todo lo que entró, asignado y sin asignar, en un solo lugar.',
      'Altas, bajas y modificaciones de interesados, eventos, usuarios, dispositivos y agencias.',
      'Detección de duplicados, para no llamar dos veces a la misma persona.',
      'Asignación automática por zona, provincia, región, agencia o reparto parejo.',
      'Exportaciones controladas: solo roles autorizados, y cada una queda registrada.',
      'Baja remota de dispositivos perdidos o robados, con un clic.',
    ],
    tech: 'Next.js · acceso con usuario, contraseña y segundo factor · actualización en tiempo real · sesiones con vencimiento automático.',
  },
  {
    id: 'vendedor', label: '3.5 Vendedor',
    intro: 'Cada vendedor trabaja su propia bandeja. No ve la cartera de los demás.',
    items: [
      'Bandeja personal con los contactos asignados y nada más.',
      'Notificación en el celular apenas se le asigna un contacto nuevo.',
      'Estados: nuevo, asignado, contactado, calificado, propuesta enviada, cerrado o perdido.',
      'Notas de cada conversación, para no perder el hilo entre llamadas.',
      'Contacto por WhatsApp desde el número oficial de Providus, con la conversación guardada y reasignable.',
    ],
    tech: '',
  },
  {
    id: 'performance', label: '3.6 Métricas',
    intro: 'La capa que convierte la operación en información para decidir. Permite ver no solo quién vende más, sino dónde falla cada uno.',
    items: [
      'Reloj de respuesta: el cronómetro arranca en la asignación. Vencido el plazo, el sistema reasigna solo.',
      'Motivos de pérdida tipificados: no contesta, precio, no le interesa, ya tiene otro plan, no califica.',
      'Por vendedor: tiempo hasta el primer intento, tasa de contacto, conversión por etapa y tiempo de ciclo.',
      'Por evento, promotora, agencia y zona: cuántos interesados dejó, cuántos se contactaron y cuántos cerraron.',
      'Tablero de dirección con el embudo completo y comparación entre períodos.',
    ],
    tech: 'Un vendedor puede contactar rápido a todos y no cerrar ninguno: tiene un problema de cierre. Otro puede cerrar bien lo que agarra pero responder a las cuatro horas: pierde por lento. Son dos problemas opuestos que en un ranking de ventas se ven igual.',
  },
];

const M1_IMAGES = ['/galeria1.png', '/galeria2.png', '/galeria3.png', '/galeria4.png', '/galeria5.png', '/galeria6.png'];

const AGENTE_HACE = [
  'Atiende las 24 horas por voz, WhatsApp y web. Un solo cerebro con tres enchufes, no tres bots distintos.',
  'Sabe con quién habla: si la persona ya está en el sistema, arranca con su historial. No vuelve a pedir lo que ya sabe.',
  'Califica y filtra antes de ocupar el tiempo de un vendedor.',
  'Informa los planes desde el catálogo cargado en el panel. No improvisa ni inventa.',
  'Arma la propuesta según lo que la persona puede pagar y se la envía por el canal donde conversa.',
  'Agenda con el vendedor cuando corresponde derivar.',
  'Cierra y cobra con link de pago. Cuando el pago entra, el estado de la ficha cambia solo.',
  'Deriva con contexto: le pasa al vendedor la conversación completa.',
];

const AGENTE_CONTROL: [string, string][] = [
  ['Base de conocimiento cerrada', 'El agente responde con información de Providus o no responde. No completa con conocimiento general de internet.'],
  ['Sin árbol de opciones', 'Conversa de verdad. No obliga a la persona a elegir entre menús.'],
  ['Declara que es una IA', 'Si se lo preguntan, lo dice. No simula ser una persona.'],
  ['Guion de pruebas ejecutado', 'No se aprueba hasta pasar todos los casos sin una cifra inventada ni una promesa fuera de lo cargado.'],
  ['Auditoría propia', 'Todo lo que registra queda igual que si lo hubiera cargado una persona: quién, cuándo y qué.'],
];

const SEGURIDAD: [string, string][] = [
  ['Cifrado en las tres etapas', 'La información está cifrada en el dispositivo, mientras viaja y cuando llega a la central. Los datos más sensibles tienen una capa adicional a nivel de campo.'],
  ['Si se pierde o roban un dispositivo', 'El equipo tiene bloqueo de pantalla; la app pide su propio acceso con PIN o huella; lo ya enviado fue borrado y lo pendiente está cifrado; la oficina da de baja el dispositivo desde el panel.'],
  ['Cada persona ve solo lo suyo', 'Superadministrador, administrador, supervisor de agencia, promotora y vendedor. La promotora carga pero no consulta la base. El vendedor ve únicamente sus contactos asignados.'],
  ['Auditoría que nadie puede borrar', 'Cada acción queda registrada con quién, qué, cuándo, desde qué conexión y desde qué dispositivo. No se puede modificar ni borrar, ni siquiera por un administrador.'],
  ['Doble verificación y sesiones que vencen', 'Para entrar al panel no alcanza la contraseña: se pide además un código. Si alguien deja el sistema abierto y se retira, la sesión se cierra sola.'],
  ['Exportaciones controladas', 'Sacar un listado es la vía más habitual de fuga de datos. Solo lo hacen roles autorizados y cada exportación queda registrada con quién y cuándo.'],
  ['Consentimiento registrado — Ley 25.326', 'Queda guardado que cada titular aceptó el uso de sus datos y de su imagen, con fecha, hora y dispositivo. El sistema acompaña el cumplimiento de la normativa argentina; las obligaciones propias de Providus corresponden a su área legal.'],
  ['Lo que no prometemos', 'Ningún sistema serio puede garantizar que es imposible de vulnerar. Lo que sí garantiza este diseño es que, aunque algo falle, los datos no queden legibles y todo quede registrado.'],
];

const INCLUIDO = [
  'Núcleo: base única, identidad y permisos, auditoría, motor de reglas y capa de canales.',
  'App de campo Android e iOS con funcionamiento sin señal, cifrado, foto, consentimiento y autoregistro por QR.',
  'Envío automático de la foto y el mensaje de bienvenida por correo e Instagram.',
  'Panel de operaciones con tiempo real, deduplicación y asignación automática.',
  'Espacio del vendedor con bandeja, estados, notas y WhatsApp desde el número oficial.',
  'Performance comercial: reloj de respuesta, reasignación, motivos de pérdida e indicadores.',
  'Club de beneficios: modo cliente con su plan, comercios adheridos, código de uso y monedero de ahorro.',
  'Modo comercio dentro de la misma app para validar los códigos, y administración completa del club desde el panel.',
  'Agente de IA por voz, WhatsApp y web, con catálogo de planes, propuesta y cobros.',
  'Pruebas de seguridad, despliegue, capacitación y documentación.',
  '90 días de garantía y acompañamiento desde la puesta en producción.',
];

const NO_INCLUIDO = [
  'Emisión de comprobantes y cobro a los comercios adheridos: el club opera y la liquidación queda calculada; facturar desde la plataforma se agrega después.',
  'Dispositivos: las tablets y celulares los aporta Providus.',
  'Integración con el sistema con el que Providus administra hoy los planes.',
  'Migración de datos históricos de vouchers o planillas.',
  'Cuentas de Apple, Google, Meta, plataforma de voz y pasarela de pagos, a nombre de Providus.',
  'Costos de consumo: mensajes, minutos de voz, comisiones y servidores.',
  'Servicio mensual de monitoreo, más allá de los 90 días de garantía.',
];

const SIN_CARGO: { t: string; d: string }[] = [
  { t: 'Informe de cierre de evento', d: 'Al terminar cada evento, la dirección recibe por correo el resumen automático: registros obtenidos, rendimiento por promotora y cuántos contactos ya fueron trabajados. Sin pedirlo.' },
  { t: 'Ranking en vivo de promotoras', d: 'Durante el evento, en pantalla. Cambia el comportamiento del equipo en el momento, no en la reunión de la semana siguiente.' },
  { t: 'Modo kiosco en los dispositivos', d: 'La tablet queda bloqueada en la aplicación: no se puede salir a redes sociales ni a ninguna otra app durante el evento.' },
  { t: 'Vista de dirección y alertas automáticas', d: 'Los indicadores del negocio en una sola pantalla pensada para la conducción, y avisos automáticos cuando algo se sale de lo normal.' },
];

const COSTOS_APARTE: [string, string][] = [
  ['Apple Developer', 'USD 99 por año'],
  ['Google Play', 'USD 25, pago único'],
  ['Servidores e infraestructura', 'Según volumen de uso'],
  ['Mensajes de WhatsApp', 'Tarifa de Meta por conversación'],
  ['Minutos de voz del agente', 'Tarifa de la plataforma por minuto'],
  ['Pasarela de pagos', 'Comisión por transacción'],
];

const ETAPAS_IMPL = [
  { n: '01', t: 'Definiciones', d: 'Se acuerdan los campos del formulario, las reglas de asignación, los roles y las agencias. Providus inicia los trámites de las cuentas.' },
  { n: '02', t: 'Construcción', d: 'Areté desarrolla el módulo completo, con avances visibles durante el proceso.' },
  { n: '03', t: 'Entorno de pruebas', d: 'Providus prueba el sistema con datos de prueba y solicita ajustes antes de que toque un dato real.' },
  { n: '04', t: 'Piloto', d: 'Uso en una situación real con un grupo reducido, antes de abrirlo a toda la red.' },
  { n: '05', t: 'Producción', d: 'Alta de todos los usuarios y dispositivos, capacitación y puesta en marcha completa.' },
];

const NECESITAMOS = [
  { n: '01', t: 'Definiciones del sistema', d: 'Campos del formulario, reglas de asignación, roles, agencias y plazo de respuesta exigido a los vendedores.' },
  { n: '02', t: 'Cuenta Apple Developer', d: 'Requiere número D-U-N-S y verificación de Apple: es el trámite más lento, conviene iniciarlo primero.' },
  { n: '03', t: 'Cuenta Google Play', d: 'Para distribuir la app en los dispositivos Android.' },
  { n: '04', t: 'Cuenta de Meta', d: 'WhatsApp Business e Instagram profesional vinculados, para los envíos automáticos.' },
  { n: '05', t: 'Material de marca', d: 'Logo y colores para el marco de las fotos y las piezas del sistema.' },
  { n: '06', t: 'Dispositivos', d: 'Tablets o celulares para las promotoras.' },
  { n: '07', t: 'Un responsable del proyecto', d: 'Una persona de Providus que coordine, valide y destrabe.' },
  { n: '08', t: 'Un evento real', d: 'Para el piloto, antes de la puesta en marcha completa.' },
];

const KPIS_DIRECCION: { k: string; v: string; d: string }[] = [
  { k: 'Captación del mes',        v: 'Registros',   d: 'Cuántos interesados entraron, contra el mes anterior.' },
  { k: 'Velocidad de respuesta',   v: 'Minutos',     d: 'Cuánto tarda el equipo en hacer el primer contacto.' },
  { k: 'Contactos sin trabajar',   v: 'Pendientes',  d: 'Cuántos siguen sin que nadie los llame, y desde cuándo.' },
  { k: 'Conversión a suscripción', v: 'Porcentaje',  d: 'Del total captado, cuántos terminaron firmando.' },
  { k: 'Rendimiento por evento',   v: 'Ranking',     d: 'Qué eventos rinden y cuáles no justifican volver.' },
  { k: 'Rendimiento por agencia',  v: 'Ranking',     d: 'Qué agencias y vendedores están arriba y cuáles abajo.' },
  { k: 'Motivos de pérdida',       v: 'Ranking',     d: 'Por qué se caen las ventas: precio, no contesta, no califica.' },
  { k: 'Agente contra humano',     v: 'Comparación', d: 'Qué convierte mejor y en qué horarios conviene cada uno.' },
];

const ALERTAS: string[] = [
  'Hay 14 contactos del evento del sábado sin trabajar hace 3 días.',
  'La agencia Córdoba Norte bajó 40% respecto del mes pasado.',
  'Un vendedor tiene 20 contactos asignados y contactó 3.',
  'El tiempo de primer llamado pasó de 20 minutos a 4 horas esta semana.',
  'Un evento cargó la mitad de registros que el promedio de los últimos tres.',
];

const CLUB_MODOS = [
  { id: 'cliente',  icon: Wallet,            label: 'Cliente' },
  { id: 'comercio', icon: Store,             label: 'Comercio' },
  { id: 'panel',    icon: SlidersHorizontal, label: 'Providus' },
] as const;

type ClubModo = (typeof CLUB_MODOS)[number]['id'];

const CLUB_COMERCIOS: { n: string; r: string; d: string }[] = [
  { n: 'Farmacia Belgrano',  r: 'Salud',       d: '15%' },
  { n: 'Supermercado Sur',   r: 'Almacén',     d: '10%' },
  { n: 'Estación Norte',     r: 'Combustible', d: '8%'  },
  { n: 'Óptica Central',     r: 'Salud',       d: '20%' },
];

const CLUB_PANEL: string[] = [
  'Alta de comercios con datos fiscales, rubro y sucursales.',
  'Reglas de beneficio: porcentaje o monto fijo, tope por operación y por mes, vigencia, días y horarios, exclusiones.',
  'Altas, bajas y suspensiones sin tocar nada del resto del sistema.',
  'Reportes: uso por comercio, ahorro entregado, ranking de comercios y de clientes más activos.',
  'Base de la liquidación mensual ya calculada por período.',
];

const EVOLUCION = [
  { n: '01', t: 'Facturación a los comercios adheridos', d: 'El club entra en esta propuesta y queda operando, con la liquidación de cada período ya calculada. Lo que se agrega después es emitir el comprobante y cobrarle al comercio desde la plataforma.' },
  { n: '02', t: 'Integración con el sistema de planes', d: 'Para que el estado del cliente y la imputación de beneficios a la cuota funcionen en tiempo real.' },
  { n: '03', t: 'Nuevas agencias y franquicias', d: 'Se suman creando usuarios y permisos. La plataforma nace preparada para crecer sin rehacerse.' },
];

// ── Accordion ─────────────────────────────────────────────────────────────────
function Accordion({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid var(--linea)' }}>
      <button onClick={() => setOpen(v => !v)} style={{
        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '22px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: 16,
      }}>
        <span style={{ fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 700, fontSize: 15, color: open ? 'var(--hueso)' : 'rgba(242,239,233,0.7)', letterSpacing: '-0.01em', transition: 'color 0.2s' }}>{title}</span>
        <span style={{
          width: 28, height: 28, flexShrink: 0, border: '1px solid var(--linea)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: open ? 'rgba(47,123,246,0.1)' : 'transparent',
          borderColor: open ? 'rgba(47,123,246,0.4)' : 'var(--linea)',
          transition: 'all 0.2s',
        }}>
          <ChevronDown size={14} color={open ? 'var(--azul-luz)' : 'var(--ceniza)'} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s ease, color 0.2s' }} />
        </span>
      </button>
      <div style={{ overflow: 'hidden', maxHeight: open ? 999 : 0, transition: 'max-height 0.4s cubic-bezier(0.16,0.84,0.28,1)', paddingBottom: open ? 24 : 0 }}>
        {children}
      </div>
    </div>
  );
}

// ── ElasticSolucion — desktop: elastic horizontal / mobile: elastic vertical ──
// Panel mobile que mide su propio contenido en vez de adivinar un maxHeight
// fijo — antes cortaba el texto de las pestañas más largas (ej. "Envíos"
// con la nota técnica de Instagram) porque el contenido real superaba el
// valor fijo que se usaba para animar la expansión.
function MobilePanelContent({ isActive, children }: { isActive: boolean; children: React.ReactNode }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(2000);

  useEffect(() => {
    if (innerRef.current) setHeight(innerRef.current.scrollHeight);
  }, [isActive, children]);

  return (
    <div style={{ overflow: 'hidden', maxHeight: isActive ? height : 0, transition: 'max-height 0.5s cubic-bezier(0.25,1,0.5,1)' }}>
      <div ref={innerRef} style={{ padding: '14px 18px 20px', borderTop: '1px solid var(--linea)' }}>
        {children}
      </div>
    </div>
  );
}

function ElasticSolucion({ items }: { items: { id: string; label: string; content: React.ReactNode }[] }) {
  const [activeId, setActiveId] = useState(items[0].id);
  const [isMobile, setIsMobile] = useState(false);
  // Foto arriba (proporcion fija, como Dax Cards) + texto abajo, en bloques
  // separados — sin superponer texto sobre la foto. La foto NO es un
  // numero de pixeles fijo: es un PORCENTAJE fijo del panel (40%, igual
  // espiritu que el 200/480 de Dax) para que nunca se vea chica/aplastada
  // en las pestañas con texto largo. El alto total se MIDE del contenido
  // real de la pestaña activa: el contenido varia mucho entre pestañas
  // ("Vendedor" corto, "App de campo" largo) y un numero fijo deja hueco
  // vacio en las cortas o corta texto en las largas.
  const IMG_RATIO = 0.4;
  const [rowHeight, setRowHeight] = useState(700);
  // Refs de una fila GEMELA, oculta y SIN transiciones (ver mas abajo) que
  // se usa solo para medir. Medir la fila visible fallaba porque esta
  // animandose (flex 0.7s de ancho, height 0.4s de alto): cualquier
  // medicion mientras esa animacion todavia se mueve agarra un numero de
  // a mitad de camino, dispara un alto nuevo, eso dispara OTRA animacion,
  // que se vuelve a medir a mitad de camino de esa... y el numero se
  // dispara solo (llegue a ver filas de 4000px+ asi). La fila gemela no
  // tiene transiciones: el ancho de su columna activa cambia INSTANTANEO
  // en el mismo render, asi que medirla es inmediato y no se retroalimenta.
  const measureRefs = useRef<Record<string, HTMLDivElement | null>>({});
  // Callback de ref ESTABLE por id (no una arrow function nueva en cada
  // render) para que React no desmonte/remonte el ref en cada render de
  // ida y vuelta — asi no hay ninguna ventana donde measureRefs.current
  // pueda leerse a mitad de una reasignacion.
  const measureRefSetters = useRef<Record<string, (el: HTMLDivElement | null) => void>>({});
  const getMeasureRef = (id: string) => {
    if (!measureRefSetters.current[id]) {
      measureRefSetters.current[id] = (el: HTMLDivElement | null) => { measureRefs.current[id] = el; };
    }
    return measureRefSetters.current[id];
  };
  const imgHeight = Math.round(rowHeight * IMG_RATIO);
  // La fuente monoespaciada de las etiquetas/notas todavia puede estar
  // cargando en los primeros segundos de vida de la pagina. Si se mide
  // JUSTO en ese momento, el texto se envuelve distinto al que va a tener
  // una vez que la fuente final swapea adentro -> medicion un poco corta
  // (visto en pruebas reales: overflow de 100-300px SOLO en la primera
  // pestaña tocada apenas carga la pagina, nunca en las siguientes).
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) { setFontsReady(true); return; }
    document.fonts.ready.then(() => setFontsReady(true)).catch(() => setFontsReady(true));
  }, []);

  useLayoutEffect(() => {
    if (isMobile) return;
    const measure = () => {
      const el = measureRefs.current[activeId];
      if (!el) return;
      const contentHeight = el.getBoundingClientRect().height;
      // El texto ocupa (1 - IMG_RATIO) del total -> despejamos el total.
      const total = (contentHeight + 1) / (1 - IMG_RATIO);
      setRowHeight(Math.round(total));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeId, isMobile, fontsReady]);

  if (isMobile) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--linea)' }}>
        {items.map((item, idx) => {
          const isActive = activeId === item.id;
          const img = M1_IMAGES[idx] ?? '/galeria1.png';
          return (
            <div key={item.id} style={{ background: '#050505' }}>
              <div onClick={() => setActiveId(item.id)} style={{ position: 'relative', height: isActive ? 260 : 48, transition: 'height 0.6s cubic-bezier(0.25,1,0.5,1)', overflow: 'hidden', cursor: 'pointer' }}>
                <Image src={img} alt={item.label} fill sizes="100vw" style={{ objectFit: 'cover', transform: isActive ? 'scale(1.02)' : 'scale(1.1)', transition: 'transform 1s cubic-bezier(0.25,1,0.5,1), filter 0.5s', filter: isActive ? 'brightness(0.65) saturate(0.8)' : 'brightness(0.32) saturate(0.4)' }} />
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 14, background: isActive ? 'none' : 'rgba(5,5,5,0.2)' }}>
                  <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', color: isActive ? 'rgba(242,239,233,0.9)' : 'rgba(242,239,233,0.75)', whiteSpace: 'nowrap' }}>{item.label}</span>
                  <ChevronDown size={11} color="rgba(242,239,233,0.6)" style={{ transform: isActive ? 'rotate(180deg)' : 'none', transition: 'transform 0.4s', flexShrink: 0 }} />
                </div>
              </div>
              <MobilePanelContent isActive={isActive}>
                <span style={{ display: 'inline-block', marginBottom: 8, padding: '2px 8px', border: '1px solid rgba(92,154,255,0.4)', background: 'rgba(47,123,246,0.12)', fontFamily: 'var(--f-mono), monospace', fontSize: 8, letterSpacing: '0.24em', textTransform: 'uppercase', color: 'var(--azul-luz)' }}>{item.label}</span>
                {item.content}
              </MobilePanelContent>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      {/* Fila gemela oculta, SIN transiciones — solo para medir (ver arriba). */}
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, visibility: 'hidden', pointerEvents: 'none', zIndex: -1, display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        {items.map((item) => (
          <div key={item.id} style={{ flex: activeId === item.id ? 5 : 1, minWidth: 0 }}>
            <div ref={getMeasureRef(item.id)} style={{ padding: '18px 20px' }}>
              <span style={{ display: 'inline-block', marginBottom: 10, padding: '2px 8px', fontFamily: 'var(--f-mono), monospace', fontSize: 8, letterSpacing: '0.24em', textTransform: 'uppercase' }}>{item.label}</span>
              {item.content}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 1, background: 'var(--linea)', height: rowHeight, alignItems: 'stretch', transition: 'height 0.4s cubic-bezier(0.25,1,0.5,1)' }}>
        {items.map((item, idx) => {
          const isActive = activeId === item.id;
          const img = M1_IMAGES[idx] ?? '/galeria1.png';
          return (
            <div key={item.id} onMouseEnter={() => setActiveId(item.id)} onClick={() => setActiveId(item.id)} style={{ flex: isActive ? 5 : 1, transition: 'flex 0.7s cubic-bezier(0.25,1,0.5,1)', cursor: 'pointer', overflow: 'hidden', minWidth: 0, display: 'flex', flexDirection: 'column', background: '#050505' }}>
              {/* Foto — colapsada: ocupa TODA la columna. Activa: solo la
                  franja de arriba (40%), el texto va debajo. */}
              <div style={{ position: 'relative', height: isActive ? imgHeight : '100%', flexShrink: 0, overflow: 'hidden', transition: 'height 0.5s cubic-bezier(0.25,1,0.5,1)' }}>
                <Image src={img} alt={item.label} fill sizes="20vw" style={{ objectFit: 'cover', transform: isActive ? 'scale(1.03)' : 'scale(1.1)', transition: 'transform 1s cubic-bezier(0.25,1,0.5,1), filter 0.5s', filter: isActive ? 'brightness(0.75) saturate(0.8)' : 'brightness(0.38) saturate(0.45)' }} />
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: isActive ? 0 : 1, transition: 'opacity 0.2s', pointerEvents: 'none' }}>
                  <span style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(242,239,233,0.9)', whiteSpace: 'nowrap' }}>{item.label}</span>
                </div>
              </div>
              {/* Texto — solo existe visualmente cuando esta activa; colapsada
                  no ocupa espacio (la foto de arriba lo cubre todo). */}
              <div style={{ flex: isActive ? 1 : 0, minHeight: 0, padding: isActive ? '18px 20px' : '0px 20px', background: '#050505', borderTop: isActive ? '1px solid var(--linea)' : 'none', opacity: isActive ? 1 : 0, transform: isActive ? 'translateY(0)' : 'translateY(6px)', transition: 'opacity 0.35s 0.12s, transform 0.35s 0.12s, flex 0.5s cubic-bezier(0.25,1,0.5,1), padding 0.5s', overflow: 'hidden' }}>
                <span style={{ display: 'inline-block', marginBottom: 10, padding: '2px 8px', border: '1px solid rgba(92,154,255,0.4)', background: 'rgba(47,123,246,0.12)', fontFamily: 'var(--f-mono), monospace', fontSize: 8, letterSpacing: '0.24em', textTransform: 'uppercase', color: 'var(--azul-luz)' }}>{item.label}</span>
                {item.content}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── ElasticComparacion ────────────────────────────────────────────────────────
function ElasticComparacion({ items }: { items: typeof COMPARACION }) {
  const [hovered, setHovered] = useState<number | null>(null);
  return (
    <div>
      <div className="p-cmp-head" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: 'var(--linea)', marginBottom: 1 }}>
        <div style={{ padding: '12px 28px', background: '#050505', borderBottom: '2px solid rgba(239,68,68,0.3)' }}>
          <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'rgba(239,68,68,0.55)', display: 'flex', alignItems: 'center', gap: 8 }}><X size={9} /> Hoy, con vouchers</span>
        </div>
        <div style={{ padding: '12px 28px', background: 'rgba(47,123,246,0.04)', borderBottom: '2px solid var(--azul)' }}>
          <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'var(--azul-luz)', display: 'flex', alignItems: 'center', gap: 8 }}><Check size={9} /> Con la plataforma</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--linea)' }}>
        {items.map((row, i) => {
          const isHov = hovered === i;
          return (
            <div key={i} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="p-cmp-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: 'var(--linea)' }}>
              <div style={{ padding: isHov ? '28px 28px' : '20px 28px', background: isHov ? 'rgba(239,68,68,0.05)' : '#050505', transition: 'padding 0.3s, background 0.3s', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(239,68,68,0.45)', flexShrink: 0, marginTop: 10 }} />
                <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, lineHeight: 1.78, color: isHov ? 'rgba(242,239,233,0.45)' : 'rgba(242,239,233,0.3)', fontStyle: 'italic', transition: 'color 0.3s' }}>{row.antes}</p>
              </div>
              <div style={{ padding: isHov ? '28px 28px' : '20px 28px', background: isHov ? 'rgba(47,123,246,0.08)' : 'rgba(47,123,246,0.02)', transition: 'padding 0.3s, background 0.3s', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <Check size={12} color={isHov ? 'var(--azul-luz)' : 'var(--azul)'} style={{ flexShrink: 0, marginTop: 5, transition: 'color 0.3s' }} />
                <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, lineHeight: 1.78, color: isHov ? 'var(--hueso)' : 'rgba(242,239,233,0.6)', transition: 'color 0.3s' }}>{row.despues}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── VideoConSonido — autoplay muteado + botón para activar audio ─────────────
function VideoConSonido() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(true);
  const [isFull, setIsFull] = useState(false);

  const toggleSonido = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  useEffect(() => {
    const onChange = () => setIsFull(document.fullscreenElement === containerRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen();
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: 18, pointerEvents: 'auto', background: '#050505' }}>
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="/video_provirus-poster.jpg"
        style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', borderRadius: 18 }}
      >
        <source src="/video_provirus.mp4" type="video/mp4" />
      </video>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(5,5,5,0.55) 0%, transparent 30%)' }} />
      <div style={{ position: 'absolute', bottom: 16, left: 20, right: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'rgba(92,154,255,0.65)', border: '1px solid rgba(92,154,255,0.2)', padding: '3px 10px', backdropFilter: 'blur(8px)' }}>Areté Soluciones</span>
        <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.2em', color: 'rgba(242,239,233,0.3)' }}>aretesoluciones.space</span>
      </div>
      <button
        onClick={toggleSonido}
        aria-label={muted ? 'Activar sonido' : 'Silenciar'}
        style={{
          position: 'absolute', top: 16, right: 16,
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '9px 16px', borderRadius: 999,
          background: muted ? 'rgba(47,123,246,0.9)' : 'rgba(5,5,5,0.75)',
          border: `1px solid ${muted ? 'rgba(47,123,246,1)' : 'rgba(255,255,255,0.2)'}`,
          color: '#fff', cursor: 'pointer', backdropFilter: 'blur(8px)',
          fontFamily: 'var(--f-mono), monospace', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase',
          transition: 'all 0.2s',
        }}
      >
        {muted ? <Volume2 size={13} /> : <VolumeX size={13} />}
        {muted ? 'Activar sonido' : 'Silenciar'}
      </button>
      <button
        onClick={toggleFullscreen}
        aria-label={isFull ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}
        style={{
          position: 'absolute', top: 16, left: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: 34, height: 34, borderRadius: 999,
          background: 'rgba(5,5,5,0.6)', border: '1px solid rgba(255,255,255,0.2)',
          color: '#fff', cursor: 'pointer', backdropFilter: 'blur(8px)',
          transition: 'all 0.2s',
        }}
      >
        {isFull ? <Minimize size={14} /> : <Maximize size={14} />}
      </button>
    </div>
  );
}

// ── ProvidusLogoVideo — el logo real de Providus en su oficina, filmado en
// el mismo lugar que el video del hero. 20s con audio propio: se trata como
// un video con intencion de verse, no un loop de fondo (mismo patron de
// sonido que VideoConSonido, pero sin loop). ──────────────────────────────
function ProvidusLogoVideo({ rounded = true }: { rounded?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(true);
  const [isFull, setIsFull] = useState(false);

  const toggleSonido = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  useEffect(() => {
    const onChange = () => setIsFull(document.fullscreenElement === containerRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen();
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', aspectRatio: '16/9', overflow: 'hidden', borderRadius: rounded ? 18 : 0, border: rounded ? '1px solid var(--linea)' : 'none', background: '#050505' }}>
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        preload="metadata"
        poster="/providus_logo-poster.jpg"
        style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
      >
        <source src="/providus_logo.mp4" type="video/mp4" />
      </video>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(5,5,5,0.4) 0%, transparent 30%)', pointerEvents: 'none' }} />
      <button
        onClick={toggleSonido}
        aria-label={muted ? 'Activar sonido' : 'Silenciar'}
        style={{
          position: 'absolute', bottom: 16, right: 16,
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '9px 16px', borderRadius: 999,
          background: muted ? 'rgba(47,123,246,0.9)' : 'rgba(5,5,5,0.75)',
          border: `1px solid ${muted ? 'rgba(47,123,246,1)' : 'rgba(255,255,255,0.2)'}`,
          color: '#fff', cursor: 'pointer', backdropFilter: 'blur(8px)',
          fontFamily: 'var(--f-mono), monospace', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase',
          transition: 'all 0.2s',
        }}
      >
        {muted ? <Volume2 size={13} /> : <VolumeX size={13} />}
        {muted ? 'Activar sonido' : 'Silenciar'}
      </button>
      <button
        onClick={toggleFullscreen}
        aria-label={isFull ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}
        style={{
          position: 'absolute', top: 16, left: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: 34, height: 34, borderRadius: 999,
          background: 'rgba(5,5,5,0.6)', border: '1px solid rgba(255,255,255,0.2)',
          color: '#fff', cursor: 'pointer', backdropFilter: 'blur(8px)',
          transition: 'all 0.2s',
        }}
      >
        {isFull ? <Minimize size={14} /> : <Maximize size={14} />}
      </button>
    </div>
  );
}

// ── AgentWidget — botón de llamada real por WebRTC (@11labs/client), igual
// al que ya funciona en /empresa/agentes-ia. El botón anterior ("Probar el
// agente") era un texto chico y transparente que solo funcionaba si
// encontraba el widget flotante global en el DOM — casi invisible y frágil.
// Este widget es autocontenido: conecta la llamada él mismo. ──────────────
type CallStatus = 'idle' | 'connecting' | 'active' | 'error';

function AgentWidget({ agentId, label }: { agentId: string; label: string }) {
  const otherVoiceAllowed = useOtherVoiceDemosAllowed();
  const convRef = useRef<Conversation | null>(null);
  const [status, setStatus] = useState<CallStatus>('idle');

  const start = useCallback(async () => {
    if (status !== 'idle' && status !== 'error') return;
    setStatus('connecting');
    try {
      if (!(await confirmOtherVoiceDemoAllowed())) { setStatus('error'); return; }
      const conv = await Conversation.startSession({
        agentId,
        onConnect:    () => setStatus('active'),
        onDisconnect: () => { convRef.current = null; setStatus('idle'); },
        onError:      () => setStatus('error'),
      });
      convRef.current = conv;
    } catch {
      setStatus('error');
    }
  }, [agentId, status]);

  const stop = useCallback(async () => {
    await convRef.current?.endSession();
    convRef.current = null;
    setStatus('idle');
  }, []);

  const isActive = status === 'active';
  const isBusy   = status === 'connecting';
  const isError  = status === 'error';

  if (!otherVoiceAllowed && status !== 'active') return <p role="status" style={{ color: '#aeb8c6', fontSize: 13, textAlign: 'center' }}>Demo de voz temporalmente no disponible</p>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
      {isActive && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, height: 36, padding: '0 8px' }}>
          {[0.6, 1, 0.8, 1.2, 0.7, 1, 0.9].map((h, i) => (
            <span key={i} style={{ display: 'block', width: 3, height: `${h * 24}px`, borderRadius: 3, background: 'rgba(47,123,246,0.8)', animation: 'agWave 0.9s ease-in-out infinite alternate', animationDelay: `${i * 0.09}s` }} />
          ))}
        </div>
      )}

      <button
        onClick={isActive ? stop : start}
        disabled={isBusy}
        style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '0 28px', height: 58, borderRadius: 999,
          background: isActive ? 'rgba(239,68,68,0.12)' : isError ? 'rgba(239,68,68,0.10)' : 'rgba(47,123,246,0.10)',
          border: `1.5px solid ${isActive ? 'rgba(239,68,68,0.6)' : isError ? 'rgba(239,68,68,0.45)' : 'rgba(47,123,246,0.4)'}`,
          color: 'var(--hueso)',
          cursor: isBusy ? 'wait' : 'pointer',
          transition: 'all 0.25s ease',
          fontFamily: 'var(--f-display), Montserrat, sans-serif',
          fontSize: 14, fontWeight: 700, letterSpacing: '0.05em',
          whiteSpace: 'nowrap', outline: 'none', position: 'relative',
        }}
      >
        {isActive && (
          <>
            <span style={{ position: 'absolute', inset: -5, borderRadius: 999, border: '1px solid rgba(239,68,68,0.35)', animation: 'agPulse 1.8s ease-out infinite' }} />
            <span style={{ position: 'absolute', inset: -10, borderRadius: 999, border: '1px solid rgba(239,68,68,0.15)', animation: 'agPulse 1.8s ease-out infinite', animationDelay: '0.5s' }} />
          </>
        )}
        <span style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
          background: isActive ? 'rgba(239,68,68,0.18)' : isError ? 'rgba(239,68,68,0.12)' : 'rgba(47,123,246,0.15)',
          border: `1px solid ${isActive ? 'rgba(239,68,68,0.5)' : isError ? 'rgba(239,68,68,0.35)' : 'rgba(47,123,246,0.4)'}`,
        }}>
          {isBusy ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(47,123,246,0.8)" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2a10 10 0 0 1 10 10" style={{ animation: 'agSpin 0.8s linear infinite' }} />
            </svg>
          ) : isActive ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="rgba(239,68,68,0.9)" stroke="none"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
          ) : (
            <Mic size={14} color="rgba(47,123,246,1)" strokeWidth={2.5} />
          )}
        </span>
        <span style={{ color: isActive ? 'rgba(239,68,68,0.9)' : isError ? 'rgba(239,68,68,0.8)' : 'var(--hueso)' }}>
          {isBusy ? 'Conectando...' : isActive ? `Colgar a ${label}` : isError ? 'Reintentar' : `Llamar a ${label}`}
        </span>
      </button>

      {isActive && (
        <p style={{ fontSize: 12, color: 'rgba(242,239,233,0.35)', fontFamily: 'var(--f-mono), monospace', letterSpacing: '0.1em', textTransform: 'uppercase', margin: 0 }}>
          En llamada · hablá con el agente
        </p>
      )}

      <style>{`
        @keyframes agPulse { 0% { transform: scale(1); opacity: 0.7; } 100% { transform: scale(1.6); opacity: 0; } }
        @keyframes agWave { from { transform: scaleY(0.4); } to { transform: scaleY(1.2); } }
        @keyframes agSpin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

// Mismos datos del agente Providus que ya está en vivo en /empresa/agentes-ia
// — no se inventa nada, es el mismo agent_id real, con la misma descripción.
const PROVIDUS_AGENT = {
  id:           'agent_3801m2tym6e2etat5aypjqykydty',
  tipo:         'Renta y Capitalización',
  tagline:      'Inversiones · Rendimientos · Planificación financiera',
  emoji:        '📈',
  desc:         'Asesor financiero de voz. Explica instrumentos de renta y capitalización, orienta sobre rendimientos, responde consultas de inversión y agenda reuniones con el equipo — disponible las 24 hs.',
  caps: [
    'Consultas sobre instrumentos de inversión',
    'Información de rendimientos y plazos',
    'Orientación en planificación financiera',
    'Agendamiento con asesores del equipo',
  ],
  accentColor:  'rgba(250,204,21,1)',
  accentBg:     'rgba(250,204,21,0.06)',
  accentBorder: 'rgba(250,204,21,0.2)',
  label:        'Providus',
};

// ── ProvidusAgentCard — la misma card de /empresa/agentes-ia, con los datos
// reales del agente de Providus, para que se pueda probar en vivo ────────────
function ProvidusAgentCard() {
  const a = PROVIDUS_AGENT;
  return (
    <div style={{
      maxWidth: 620, margin: '0 auto',
      border: `1px solid ${a.accentBorder}`, background: a.accentBg,
      borderRadius: 20, overflow: 'hidden',
      display: 'flex', flexDirection: 'column', backdropFilter: 'blur(6px)',
    }}>
      {/* El video de la oficina real de Providus reemplaza el ícono/emoji
          genérico: es la identidad visual de la card, no un adorno aparte. */}
      <ProvidusLogoVideo rounded={false} />

      <div style={{ padding: '32px 32px 40px', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div>
          <p style={{ fontSize: 11, fontFamily: 'var(--f-mono), monospace', letterSpacing: '0.2em', textTransform: 'uppercase', color: a.accentColor, marginBottom: 4 }}>{a.tipo}</p>
          <h3 style={{ fontSize: 26, fontWeight: 800, fontFamily: 'var(--f-display), Montserrat, sans-serif', color: 'var(--hueso)', margin: 0, lineHeight: 1.1 }}>{a.label}</h3>
          <p style={{ fontSize: 12, color: 'rgba(242,239,233,0.4)', fontFamily: 'var(--f-mono), monospace', letterSpacing: '0.1em', marginTop: 5 }}>{a.tagline}</p>
        </div>

        <p style={{ fontSize: 15, lineHeight: 1.7, color: 'rgba(242,239,233,0.6)', fontFamily: 'var(--f-texto), Spectral, serif', margin: 0 }}>{a.desc}</p>

        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {a.caps.map(cap => (
            <li key={cap} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'rgba(242,239,233,0.65)', fontFamily: 'var(--f-texto), Spectral, serif' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, background: a.accentColor }} />
              {cap}
            </li>
          ))}
        </ul>

        <div style={{ height: 1, background: `linear-gradient(90deg, ${a.accentBorder}, transparent)` }} />

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <AgentWidget agentId={a.id} label={a.label} />
        </div>

        <p style={{ fontSize: 11, color: 'rgba(242,239,233,0.25)', fontFamily: 'var(--f-mono), monospace', letterSpacing: '0.08em', textAlign: 'center', margin: 0 }}>
          Requiere micrófono · Mismo agente que atiende en producción, no es una demo grabada.
        </p>
      </div>
    </div>
  );
}

// ── ElasticRoadmap ─────────────────────────────────────────────────────────────
function ElasticRoadmap({ items }: { items: typeof EVOLUCION }) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--linea)' }}>
      {items.map((item, i) => {
        const isActive = activeIdx === i;
        return (
          <div key={item.n} onMouseEnter={() => setActiveIdx(i)} onMouseLeave={() => setActiveIdx(null)} style={{ display: 'grid', gridTemplateColumns: '56px 1fr', background: isActive ? 'rgba(47,123,246,0.05)' : '#050505', borderLeft: `2px solid ${isActive ? 'var(--azul)' : 'transparent'}`, transition: 'background 0.25s, border-color 0.25s', cursor: 'default' }}>
            <div style={{ padding: '24px 16px', borderRight: '1px solid var(--linea)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
              <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 11, letterSpacing: '0.18em', color: isActive ? 'var(--azul-luz)' : 'var(--azul)', transition: 'color 0.25s' }}>{item.n}</span>
            </div>
            <div style={{ padding: '24px 32px' }}>
              <p style={{ margin: '0 0 8px', fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 700, fontSize: 15, color: isActive ? 'var(--hueso)' : 'rgba(242,239,233,0.7)', letterSpacing: '-0.01em', transition: 'color 0.25s' }}>{item.t}</p>
              <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, lineHeight: 1.7, color: 'var(--ceniza)', maxHeight: isActive ? 120 : 0, overflow: 'hidden', transition: 'max-height 0.4s cubic-bezier(0.16,0.84,0.28,1)' }}>{item.d}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Club de beneficios ────────────────────────────────────────────────────────
function ClubMonedero() {
  const [v, setV] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0]?.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1500, fin = 48750;
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / dur);
        setV(Math.round(fin * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={ref} style={{ padding: '18px 18px 20px', background: 'rgba(47,123,246,0.10)', border: '1px solid rgba(47,123,246,0.3)' }}>
      <p style={{ margin: '0 0 6px', fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.2em', color: 'var(--azul-luz)' }}>AHORRO ACUMULADO</p>
      <p style={{ margin: 0, fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 900, fontSize: 30, letterSpacing: '-0.04em', color: 'var(--hueso)', lineHeight: 1 }}>
        $ {v.toLocaleString('es-AR')}
      </p>
      <p style={{ margin: '8px 0 0', fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 12, color: 'rgba(242,239,233,0.55)' }}>desde que es cliente · 23 usos</p>
    </div>
  );
}

function ClubPantallaCliente() {
  return (
    <div className="pvClubScreen">
      <div style={{ padding: '16px 18px', border: '1px solid var(--linea)', marginBottom: 12 }}>
        <p style={{ margin: '0 0 4px', fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.2em', color: 'var(--ceniza)' }}>SU PLAN</p>
        <p style={{ margin: 0, fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 700, fontSize: 15, color: 'var(--hueso)' }}>Plan Capitalización 60</p>
        <p style={{ margin: '3px 0 0', fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 12, color: 'rgba(242,239,233,0.5)' }}>Vigente · cuota 14 de 60</p>
      </div>

      <ClubMonedero />

      <p style={{ margin: '16px 0 8px', fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.2em', color: 'var(--ceniza)' }}>COMERCIOS ADHERIDOS</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--linea)' }}>
        {CLUB_COMERCIOS.map((c) => (
          <div key={c.n} style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, padding: '11px 14px', background: '#050505' }}>
            <span>
              <span style={{ display: 'block', fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 600, fontSize: 12.5, color: 'var(--hueso)' }}>{c.n}</span>
              <span style={{ fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 11, color: 'rgba(242,239,233,0.42)' }}>{c.r}</span>
            </span>
            <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 12, color: 'var(--azul-luz)', whiteSpace: 'nowrap' }}>{c.d}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ClubPantallaComercio() {
  const [estado, setEstado] = useState<'espera' | 'ok'>('espera');

  useEffect(() => {
    if (estado !== 'ok') return;
    const t = setTimeout(() => setEstado('espera'), 2600);
    return () => clearTimeout(t);
  }, [estado]);

  return (
    <div className="pvClubScreen">
      <p style={{ margin: '0 0 10px', fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.2em', color: 'var(--ceniza)' }}>VALIDAR CÓDIGO DEL CLIENTE</p>

      <div style={{ padding: '30px 18px', textAlign: 'center', border: `1px solid ${estado === 'ok' ? 'rgba(34,197,94,0.45)' : 'var(--linea)'}`, background: estado === 'ok' ? 'rgba(34,197,94,0.06)' : 'transparent', transition: 'all .3s', marginBottom: 12 }}>
        {estado === 'ok' ? (
          <>
            <Check size={26} color="#22c55e" />
            <p style={{ margin: '10px 0 0', fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 700, fontSize: 14, color: '#22c55e' }}>Operación registrada</p>
          </>
        ) : (
          <>
            <p style={{ margin: 0, fontFamily: 'var(--f-mono), monospace', fontSize: 26, letterSpacing: '0.24em', color: 'var(--hueso)' }}>4K7Q</p>
            <p style={{ margin: '8px 0 0', fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 12, color: 'rgba(242,239,233,0.5)' }}>vence en 02:41</p>
          </>
        )}
      </div>

      <button
        onClick={() => setEstado('ok')}
        disabled={estado === 'ok'}
        style={{
          width: '100%', padding: '14px 0', cursor: estado === 'ok' ? 'default' : 'pointer',
          background: estado === 'ok' ? 'transparent' : 'rgba(47,123,246,0.12)',
          border: `1px solid ${estado === 'ok' ? 'var(--linea)' : 'rgba(47,123,246,0.5)'}`,
          color: estado === 'ok' ? 'var(--ceniza)' : 'var(--azul-luz)',
          fontFamily: 'var(--f-mono), monospace', fontSize: 10.5, letterSpacing: '0.2em', textTransform: 'uppercase', transition: 'all .25s',
        }}
      >
        {estado === 'ok' ? 'Listo' : 'Validar'}
      </button>

      <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--linea)' }}>
        <p style={{ margin: '0 0 8px', fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.2em', color: 'var(--ceniza)' }}>ESTE PERÍODO</p>
        {([['Operaciones', '142'], ['Beneficio entregado', '$ 96.300']] as [string, string][]).map(([k, val]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0' }}>
            <span style={{ fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 12.5, color: 'rgba(242,239,233,0.55)' }}>{k}</span>
            <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 12, color: 'var(--hueso)' }}>{val}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ClubPantallaPanel() {
  return (
    <div className="pvClubScreen">
      <p style={{ margin: '0 0 12px', fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.2em', color: 'var(--ceniza)' }}>ADMINISTRACIÓN DEL CLUB</p>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        {CLUB_PANEL.map((item) => (
          <li key={item} style={{ position: 'relative', padding: '0 0 13px 16px', marginBottom: 13, borderBottom: '1px solid var(--linea)', fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 12.5, lineHeight: 1.55, color: 'rgba(242,239,233,0.68)' }}>
            <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 7, width: 5, height: 5, background: 'var(--azul)' }} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ClubShowcase() {
  const [modo, setModo] = useState<ClubModo>('cliente');

  return (
    <div className="pvClub">
      <div>
        <p className={s.bandNum} style={{ color: 'var(--azul)', marginBottom: 18 }}>Por qué cambia el negocio</p>
        <p className={s.bandBody} style={{ marginBottom: 14 }}>
          Un plan de capitalización se paga durante años y, entre cuota y cuota, la empresa desaparece de la vida del cliente. El único contacto es el cobro. Cuando el único contacto es el cobro, la baja es cuestión de tiempo.
        </p>
        <p className={s.bandBody} style={{ marginBottom: 14 }}>
          El club invierte eso: convierte el plan en algo que el cliente <strong>usa</strong> todos los meses y que le devuelve plata visible. El mismo dinero que hoy se gasta en recuperar al que se fue, ahí retiene al que ya está. Y arma un argumento de venta que ningún competidor que venda solamente el plan puede igualar.
        </p>
        <p className={s.bandPull} style={{ marginTop: 26 }}>
          Un cliente que abre la app todos los meses no se da de baja.
        </p>
      </div>

      <div>
        <div style={{ display: 'flex', gap: 1, background: 'var(--linea)', marginBottom: 16 }}>
          {CLUB_MODOS.map(({ id, icon: Icon, label }) => {
            const on = modo === id;
            return (
              <button key={id} onClick={() => setModo(id)} style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                padding: '12px 4px', cursor: 'pointer',
                background: on ? 'rgba(47,123,246,0.12)' : '#050505',
                border: 'none', borderTop: `2px solid ${on ? 'var(--azul)' : 'transparent'}`,
                color: on ? 'var(--azul-luz)' : 'rgba(242,239,233,0.45)',
                fontFamily: 'var(--f-mono), monospace', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase',
                transition: 'all .25s',
              }}>
                <Icon size={13} />{label}
              </button>
            );
          })}
        </div>

        <div style={{ border: '1px solid var(--linea)', background: '#050505', padding: '22px 20px', minHeight: 440 }}>
          {modo === 'cliente'  && <ClubPantallaCliente key="c" />}
          {modo === 'comercio' && <ClubPantallaComercio key="m" />}
          {modo === 'panel'    && <ClubPantallaPanel key="p" />}
        </div>

        <p style={{ margin: '12px 0 0', fontFamily: 'var(--f-texto), Spectral, serif', fontStyle: 'italic', fontSize: 12, lineHeight: 1.6, color: 'var(--ceniza)' }}>
          Pantallas ilustrativas. El diseño definitivo se acuerda en la etapa de definiciones.
        </p>
      </div>
    </div>
  );
}

// ── ProposalContent ───────────────────────────────────────────────────────────
function ProposalContent() {
  const [activeTab, setActiveTab] = useState('nucleo');
  const [accepted,  setAccepted]  = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [activeNav, setActiveNav] = useState('');
  const [pending, start] = useTransition();

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const fn = () => {
      const sections = Object.entries(sectionRefs.current);
      for (let i = sections.length - 1; i >= 0; i--) {
        const [id, el] = sections[i];
        if (el && window.scrollY + 140 >= el.offsetTop) { setActiveNav(id); break; }
      }
    };
    window.addEventListener('scroll', fn, { passive: true });
    fn();
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const scrollTo = (id: string) => sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const setRef   = (id: string) => (el: HTMLElement | null) => { sectionRefs.current[id] = el; };

  const handleAccept = () => {
    setAccepting(true);
    // El aviso por email (notifyAcceptance) depende de RESEND_API_KEY y puede
    // fallar en silencio; abrir WhatsApp directo a Marcos es lo que garantiza
    // que la aceptación llega. window.open va sincrónico, antes del await,
    // para que el navegador no lo bloquee como popup.
    window.open(
      waUrl(encodeURIComponent('Hola Marcos, te escribo por Providus S.A.: confirmamos que aceptamos la propuesta de la plataforma de captación, gestión y venta.')),
      '_blank'
    );
    start(async () => { await notifyAcceptance(); setAccepted(true); setAccepting(false); });
  };

  const NAV_ITEMS = [
    { id: 'situacion',  label: 'Situación' },
    { id: 'plataforma', label: 'Plataforma' },
    { id: 'modulo1',    label: 'Módulo 1' },
    { id: 'modulo2',    label: 'Módulo 2' },
    { id: 'seguridad',  label: 'Seguridad' },
    { id: 'direccion',  label: 'Dirección' },
    { id: 'inversion',  label: 'Inversión' },
    { id: 'proceso',    label: 'Proceso' },
  ];

  const tabsContent = TABS_M1.map(t => ({
    id: t.id,
    label: t.label,
    content: (
      <>
        <p className={s.bandBody} style={{ margin: '0 0 10px', fontSize: 13 }}>{t.intro}</p>
        <ul className={s.panelList} style={{ padding: 0, margin: 0 }}>
          {t.items.map(item => <li key={item} className={s.panelItem}><span className={s.panelDot} aria-hidden="true" />{item}</li>)}
        </ul>
        {t.tech && (
          <p style={{ margin: '16px 0 0', paddingLeft: 14, borderLeft: '2px solid rgba(242,239,233,0.14)', fontFamily: 'var(--f-mono), monospace', fontSize: 11, lineHeight: 1.7, color: 'rgba(242,239,233,0.42)' }}>{t.tech}</p>
        )}
      </>
    ),
  }));

  return (
    <>
      <RevealObserver revealClass={s.revealOn} threshold={0.08} />
      <style dangerouslySetInnerHTML={{ __html: LOCAL_CSS }} />

      {/* ── Barra de secciones (bajo el CorpHeader) ── */}
      <div style={{ position: 'sticky', top: 68, zIndex: 100 }}>
        <nav className="p-nav" style={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'nowrap', padding: '0 32px', height: 44, background: 'rgba(5,5,5,0.96)', borderBottom: '1px solid var(--linea)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', overflowX: 'auto', scrollbarWidth: 'none' }}>
          {NAV_ITEMS.map(({ id, label }) => (
            <button key={id} onClick={() => scrollTo(id)} style={{ padding: '4px 14px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--f-mono), monospace', fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: activeNav === id ? 'var(--azul-luz)' : 'rgba(242,239,233,0.4)', transition: 'color 0.2s', flexShrink: 0, borderBottom: activeNav === id ? '2px solid var(--azul)' : '2px solid transparent' }}>{label}</button>
          ))}
          <span style={{ marginLeft: 'auto', padding: '3px 10px', fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', fontFamily: 'var(--f-mono), monospace', color: 'var(--azul-luz)', border: '1px solid rgba(92,154,255,0.22)', flexShrink: 0 }}>Confidencial</span>
        </nav>
        <div className="p-nav-fade" style={{ display: 'none', position: 'absolute', top: 0, right: 0, width: 64, height: '100%', background: 'linear-gradient(to right, transparent, rgba(5,5,5,0.96))', pointerEvents: 'none' }} />
      </div>

      {/* ── Hero (VolumetricStudio + ContainerScroll + video) ── */}
      <VolumetricStudio className="overflow-visible">
        <div style={{ pointerEvents: 'auto' }}>
          {/* Espaciador: deja la zona de los focos (arriba del todo, dentro
              de este mismo section) vacía, para que el título/card de
              ContainerScroll no la toquen. No usar padding-top adentro del
              título: ContainerScroll centra su contenido con flexbox y ese
              padding se "absorbe" hacia arriba en vez de empujar hacia abajo. */}
          <div className="pv-hero-spacer" aria-hidden="true" />
          <ContainerScroll
            titleComponent={
              <div style={{ paddingLeft: 16, paddingRight: 16 }}>
                <div className={s.kicker} style={{ marginBottom: 20, justifyContent: 'center' }}>
                  <span className={s.kickerLine} />
                  <span className={s.kickerLabel}>Providus S.A. de Capitalización y Renta · Córdoba · Septiembre 2026</span>
                </div>
                <h1 className={s.heroTitle} style={{ marginBottom: 20 }}>
                  Del voucher de papel<br /><em>al dato en tiempo real.</em>
                </h1>
                <p className={s.heroSub} style={{ maxWidth: 640, margin: '0 auto 36px' }}>
                  Una sola plataforma donde el interesado se registra en el evento, llega a la oficina en el momento, se asigna solo a un vendedor y todo lo que pasa después queda medido. Con la seguridad que exige una empresa que administra el ahorro de terceros.
                </p>
                <div className="p-hero-metrics" style={{ display: 'flex', gap: 1, background: 'var(--linea)', marginBottom: 28, flexWrap: 'wrap', maxWidth: 640, margin: '0 auto 28px' }}>
                  {[
                    { val: 'USD 22.000', label: 'Inversión total', sub: 'En dos módulos' },
                    { val: '2 módulos',   label: 'Entrega',         sub: '50% al inicio · 50% al entregar' },
                    { val: '1 mes',       label: 'Por módulo',      sub: 'Desde las definiciones' },
                  ].map(({ val, label, sub }) => (
                    <div key={label} style={{ padding: '20px 28px', background: 'rgba(5,5,5,0.92)', backdropFilter: 'blur(8px)', flex: '1 1 140px' }}>
                      <div style={{ fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 900, fontSize: 'clamp(18px,2vw,24px)', letterSpacing: '-0.05em', color: 'var(--hueso)' }}>{val}</div>
                      <div style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.26em', textTransform: 'uppercase', color: 'var(--azul-luz)', margin: '5px 0 3px' }}>{label}</div>
                      <div style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 9, color: 'var(--ceniza)' }}>{sub}</div>
                    </div>
                  ))}
                </div>
              </div>
            }
          >
            <VideoConSonido />
          </ContainerScroll>
          {/* Espaciador de abajo: el giro 3D (rotateX) de la card empuja su
              borde inferior visualmente más allá de la caja reservada por
              flujo normal — sin este margen, el overflow:hidden del section
              de VolumetricStudio recorta el borde/esquina redondeada de
              abajo en línea recta. */}
          <div className="pv-hero-spacer-bottom" aria-hidden="true" />
        </div>
      </VolumetricStudio>

      {/* ── 01 Situación ── */}
      <section className={s.section} ref={setRef('situacion')}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 48 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>01 — La situación que resuelve</p>
            <h2 className={s.sectionTitle}>Antes y después<br /><em>de la plataforma.</em></h2>
            <p className={s.sectionSub}>El problema no es el papel. Es que hoy no existe forma de saber qué pasa entre el evento y la venta.</p>
          </div>
          <div className={s.reveal} data-reveal=""><ElasticComparacion items={COMPARACION} /></div>
        </div>
      </section>

      {/* ── 02 La plataforma ── */}
      <section className={`${s.section} ${s.sectionAlt}`} ref={setRef('plataforma')}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 48 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>02 — La decisión de arquitectura</p>
            <h2 className={s.sectionTitle}>Una plataforma,<br /><em>no herramientas sueltas.</em></h2>
            <p className={s.sectionSub}>Cinco caras de acceso sobre un mismo núcleo. La persona que se registra en el evento, la que habla con el agente, la que atiende el vendedor, el cliente con plan vigente y la dirección son el mismo registro.</p>
          </div>
          <div className={`${s.reveal} p-grid5`} data-reveal="" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 1, background: 'var(--linea)', marginBottom: 1 }}>
            {CARAS.map(({ icon: Icon, t, q, d }) => (
              <div key={t} style={{ background: '#050505', padding: '32px 28px' }}>
                <Icon size={18} color="var(--azul)" style={{ marginBottom: 16 }} />
                <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 700, fontSize: 17, color: 'var(--hueso)', letterSpacing: '-0.02em' }}>{t}</h3>
                <p style={{ margin: '0 0 10px', fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--azul-luz)' }}>{q}</p>
                <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontWeight: 300, fontSize: 14, lineHeight: 1.65, color: '#B4B1AB' }}>{d}</p>
              </div>
            ))}
          </div>
          <div className={s.reveal} data-reveal="" style={{ background: '#050505', border: '1px solid rgba(47,123,246,0.2)', padding: '32px 34px', marginTop: 1 }}>
            <p className={s.bandNum} style={{ color: 'var(--azul)', marginBottom: 14 }}>Núcleo compartido</p>
            <p className={s.bandBody} style={{ marginBottom: 20 }}>Base de datos única, identidad y permisos, motor de reglas, auditoría y capa de canales. Eso habilita cosas que con herramientas separadas no existen:</p>
            <ul className={s.panelList} style={{ padding: 0 }}>
              {['El agente atiende y ya sabe de qué evento vino la persona, con qué promotora y hace cuántos días. No arranca de cero.',
                'El vendedor, antes de llamar, lee lo que la persona ya conversó con el agente. No repite preguntas ni la desgasta.',
                'La dirección ve el embudo completo: evento, registro, agente, vendedor, suscripción. Hoy eso no lo puede ver nadie.',
                'Los planes, los textos, los campos y las reglas son datos cargados desde el panel, no código. Actualizar es cargar, no reprogramar.',
              ].map(item => <li key={item} className={s.panelItem}><span className={s.panelDot} aria-hidden="true" />{item}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* ── 03 Módulo 1 ── */}
      <section className={s.section} ref={setRef('modulo1')}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 52 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>03 — Módulo 1 · USD 15.000 · 1 mes</p>
            <h2 className={s.sectionTitle}>Captación, reparto<br /><em>y métricas.</em></h2>
            <p className={s.sectionSub}>Pasá el cursor por cada panel para explorar cada componente.</p>
          </div>
          <div className={s.reveal} data-reveal=""><ElasticSolucion items={tabsContent} /></div>
        </div>
      </section>

      {/* ── 04 Módulo 2 ── */}
      <section className={`${s.section} ${s.sectionAlt}`} ref={setRef('modulo2')}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 48 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>04 — Módulo 2 · USD 7.000 · 1 mes</p>
            <h2 className={s.sectionTitle}>Un agente que atiende<br /><em>y que cierra.</em></h2>
            <p className={s.sectionSub}>Por voz, WhatsApp y web, las 24 horas. Escribe en la misma ficha que los vendedores.</p>
          </div>
          <div className={`${s.reveal} pvGrid2`} data-reveal="">
            <div>
              <p className={s.bandNum} style={{ color: 'var(--azul)', marginBottom: 18 }}>Qué hace</p>
              <ul className={s.panelList} style={{ padding: 0 }}>
                {AGENTE_HACE.map(item => <li key={item} className={s.panelItem}><span className={s.panelDot} aria-hidden="true" />{item}</li>)}
              </ul>
            </div>
            <div>
              <p className={s.bandNum} style={{ marginBottom: 6 }}>Cómo se controla lo que dice</p>
              {AGENTE_CONTROL.map(([t, d]) => (
                <Accordion key={t} title={t}><p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, lineHeight: 1.7, color: '#B4B1AB' }}>{d}</p></Accordion>
              ))}
              <div style={{ marginTop: 24, padding: '18px 20px', border: '1px solid var(--linea)' }}>
                <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontStyle: 'italic', fontSize: 13, lineHeight: 1.65, color: 'var(--ceniza)' }}>
                  Hasta dónde cierra el agente por sí solo lo define Providus. Comercialmente puede llegar hasta el cobro; la formalización del contrato sigue el circuito que ustedes determinen.
                </p>
              </div>
            </div>
          </div>

          {/* ── El club de beneficios, dentro del Módulo 2 ── */}
          <div className={`${s.reveal} pvBleed`} data-reveal="" style={{
            marginTop: 72, padding: '72px max(24px, calc(50vw - 640px))',
            background: 'linear-gradient(180deg, rgba(47,123,246,0.09) 0%, rgba(5,5,5,0) 70%)',
            borderTop: '2px solid var(--azul)',
          }}>
            <div style={{ marginBottom: 52 }}>
              <p className={s.kickerLabel} style={{ marginBottom: 16, color: 'var(--azul)' }}>Incluido en este módulo · una idea de Providus</p>
              <h2 className={s.sectionTitle} style={{ marginBottom: 20 }}>El club de<br /><em>beneficios.</em></h2>
              <p className={s.sectionSub} style={{ maxWidth: 720, margin: 0 }}>
                Esta parte no la propuso Areté: la trajeron ustedes a la reunión. Nos pareció la mejor idea del día, y por eso no quedó en el listado de lo que se puede hacer más adelante: entra construida completa, adentro de este módulo, sin modificar el precio.
              </p>
            </div>

            <ClubShowcase />

            <div style={{ marginTop: 52, padding: '26px 28px', border: '1px solid var(--linea)', background: '#050505' }}>
              <p className={s.bandNum} style={{ marginBottom: 8 }}>Lo que queda preparado y no se cobra ahora</p>
              <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, lineHeight: 1.7, color: '#B4B1AB' }}>
                Cómo se le cobra al comercio adherido lo define Providus. Por decisión de diseño, todo lo que esa etapa va a necesitar se guarda desde el primer día: monto bruto de cada operación, datos fiscales del comercio, estados de saldo, períodos e importes con su moneda y fecha de cálculo. El día que quieran emitir y cobrar desde la plataforma, es un agregado sobre datos que ya están.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Probar el agente en vivo (justo despues de presentarlo en Módulo 2) ── */}
      <section className={`${s.section} ${s.sectionAlt}`} style={{ paddingTop: 8, paddingBottom: 64 }}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 40, textAlign: 'center' }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14, justifyContent: 'center' }}>Antes de seguir leyendo</p>
            <h2 className={s.sectionTitle}>Pruébenlo ustedes<br /><em>ahora mismo.</em></h2>
            <p className={s.sectionSub} style={{ margin: '0 auto' }}>Es el mismo agente de arriba, con la voz y el guion de Providus, grabado en sus propias oficinas. Un clic y le hablan directamente.</p>
          </div>
          <div className={s.reveal} data-reveal=""><ProvidusAgentCard /></div>
        </div>
      </section>

      {/* ── 05 Seguridad ── */}
      <section className={s.section} ref={setRef('seguridad')}>
        <div className={s.inner}>
          <div className={s.splitGrid}>
            <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="">
              <p className={s.kickerLabel} style={{ marginBottom: 14 }}>05 — Seguridad y cumplimiento</p>
              <h2 className={s.sectionTitle}>Diseñado desde<br /><em>la seguridad.</em></h2>
              <p className={s.sectionSub}>Los datos que maneja este sistema son de personas que pueden terminar confiándole su ahorro a Providus. La seguridad no se agrega al final.</p>
              <p className={s.bandPull} style={{ marginTop: 28 }}>Una filtración de datos de interesados no sería un problema técnico: sería un problema de reputación y un problema legal.</p>
            </div>
            <div className={`${s.reveal} ${s.revealDelay1}`} data-reveal="">
              {SEGURIDAD.map(([t, d]) => (
                <Accordion key={t} title={t}><p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, lineHeight: 1.7, color: '#B4B1AB' }}>{d}</p></Accordion>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 06 Vista de dirección ── */}
      <section className={`${s.section} ${s.sectionAlt}`} ref={setRef('direccion')}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 48 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>06 — Vista de dirección · incluida sin cargo</p>
            <h2 className={s.sectionTitle}>El sistema no espera<br /><em>a que lo miren.</em></h2>
            <p className={s.sectionSub}>Un director no entra a un tablero todos los días. Por eso los indicadores están en una sola pantalla, y lo que importa sale a buscarlo.</p>
          </div>

          <div className={`${s.reveal} p-grid5`} data-reveal="" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 1, background: 'var(--linea)', marginBottom: 40 }}>
            {KPIS_DIRECCION.map(({ k, v, d }) => (
              <div key={k} className="p-pad" style={{ background: '#050505', padding: '26px 24px' }}>
                <p style={{ margin: '0 0 8px', fontFamily: 'var(--f-mono), monospace', fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'var(--azul-luz)' }}>{v}</p>
                <h3 style={{ margin: '0 0 8px', fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 700, fontSize: 15, color: 'var(--hueso)', letterSpacing: '-0.02em' }}>{k}</h3>
                <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontWeight: 300, fontSize: 13.5, lineHeight: 1.6, color: '#B4B1AB' }}>{d}</p>
              </div>
            ))}
          </div>

          <div className={`${s.reveal} pvGrid2`} data-reveal="">
            <div>
              <p className={s.bandNum} style={{ color: 'var(--azul)', marginBottom: 12 }}>Alertas que los buscan a ustedes</p>
              <p className={s.bandBody} style={{ marginBottom: 18 }}>
                El sistema avisa por correo cuando algo se sale de lo normal. No hay que acordarse de revisar: si hay plata quedando en el camino, llega el aviso.
              </p>
              <p className={s.bandPull}>
                Un tablero se mira cuando uno se acuerda. Un aviso que dice que se están perdiendo catorce contactos, se lee.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--linea)' }}>
              {ALERTAS.map(a => (
                <div key={a} className="pvHoverRow p-nec-pad" style={{ display: 'flex', alignItems: 'flex-start', gap: 14, background: '#050505', padding: '16px 20px' }}>
                  <span className="pvPulse" style={{ flexShrink: 0, marginTop: 6, width: 6, height: 6, background: 'var(--azul)', clipPath: 'polygon(50% 0%,100% 50%,50% 100%,0% 50%)' }} />
                  <span style={{ fontFamily: 'var(--f-texto), Spectral, serif', fontStyle: 'italic', fontSize: 14, lineHeight: 1.6, color: 'rgba(242,239,233,0.72)' }}>{a}</span>
                </div>
              ))}
            </div>
          </div>

          <p className={s.reveal} data-reveal="" style={{ margin: '28px 0 0', fontFamily: 'var(--f-texto), Spectral, serif', fontStyle: 'italic', fontSize: 14, color: 'var(--ceniza)' }}>
            Las reglas de cada alerta las define Providus: qué se considera demasiado tiempo, qué caída merece un aviso y a quién le llega.
          </p>
        </div>
      </section>

      {/* ── 07 Inversión ── */}
      <section className={s.section} ref={setRef('inversion')}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 48 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>07 — Inversión</p>
            <h2 className={s.sectionTitle}>Dos módulos,<br /><em>sin sorpresas.</em></h2>
            <p className={s.sectionSub}>Cada módulo se entrega funcionando y aporta valor por sí mismo. Providus paga el segundo con el primero ya operando. El club de beneficios entra en el Módulo 1 sin modificar el precio.</p>
          </div>

          <div className="pvSplitTight">
            <div className={s.reveal} data-reveal="" style={{ padding: '48px 40px', border: '1px solid var(--linea)' }}>
              <p className={s.bandNum} style={{ marginBottom: 24 }}>Módulo 1 · Captación, reparto y métricas</p>
              <div style={{ fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 900, fontSize: 'clamp(38px,5vw,54px)', letterSpacing: '-0.05em', color: 'var(--hueso)', marginBottom: 4 }}>USD 15.000</div>
              <p style={{ margin: '0 0 32px', fontFamily: 'var(--f-mono), monospace', fontSize: 11, letterSpacing: '0.12em', color: 'var(--ceniza)' }}>1 mes · 50% al confirmar · 50% contra entrega</p>
              <ul className={s.panelList} style={{ padding: 0 }}>
                {['Núcleo, permisos y auditoría.', 'App de campo con foto, consentimiento y sin señal.', 'Envíos automáticos por correo e Instagram.', 'Panel de operaciones y asignación automática.', 'Espacio del vendedor con WhatsApp oficial.', 'Métricas de performance comercial.', 'Club de beneficios: app del cliente, monedero y comercios adheridos.', 'Validación en el comercio y administración del club desde el panel.'].map(item => (
                  <li key={item} className={s.panelItem}><span className={s.panelDot} aria-hidden="true" />{item}</li>
                ))}
              </ul>
            </div>
            <div className={`${s.reveal} ${s.revealDelay1}`} data-reveal="" style={{ padding: '48px 40px', border: '1px solid rgba(47,123,246,0.3)', background: 'rgba(47,123,246,0.04)' }}>
              <p className={s.bandNum} style={{ color: 'var(--azul)', marginBottom: 24 }}>Módulo 2 · Agente de inteligencia artificial</p>
              <div style={{ fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 900, fontSize: 'clamp(38px,5vw,54px)', letterSpacing: '-0.05em', color: 'var(--hueso)', marginBottom: 4 }}>USD 7.000</div>
              <p style={{ margin: '0 0 32px', fontFamily: 'var(--f-mono), monospace', fontSize: 11, letterSpacing: '0.12em', color: 'var(--ceniza)' }}>1 mes · 50% al iniciar · 50% contra entrega</p>
              <ul className={s.panelList} style={{ padding: 0 }}>
                {['Agente por voz, WhatsApp y web, 24/7.', 'Catálogo de planes editable desde el panel.', 'Simulador y propuesta comercial automática.', 'Links de pago y conciliación.', 'Derivación al vendedor con la conversación cargada.'].map(item => (
                  <li key={item} className={s.panelItem}><span className={s.panelDot} aria-hidden="true" />{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className={s.reveal} data-reveal="" style={{ marginTop: 2, border: '1px solid var(--linea)', padding: '40px' }}>
            <div className="pvGrid2">
              <div>
                <p className={s.bandNum} style={{ marginBottom: 12 }}>Inversión total del proyecto</p>
                <div style={{ fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 900, fontSize: 'clamp(44px,6vw,66px)', letterSpacing: '-0.05em', color: 'var(--hueso)', lineHeight: 1 }}>USD 22.000</div>
                <p style={{ margin: '14px 0 0', fontFamily: 'var(--f-texto), Spectral, serif', fontStyle: 'italic', fontSize: 15, lineHeight: 1.65, color: 'rgba(242,239,233,0.55)' }}>Sin abono mensual obligatorio. Los 90 días posteriores a la puesta en producción están cubiertos por la garantía.</p>
              </div>
              <div>
                <p className={s.bandNum} style={{ marginBottom: 12 }}>Cronograma de pagos</p>
                {[
                  ['Módulo 1 — al confirmar el proyecto', 'USD 7.500'],
                  ['Módulo 1 — contra entrega funcionando', 'USD 7.500'],
                  ['Módulo 2 — al iniciar el módulo', 'USD 3.500'],
                  ['Módulo 2 — contra entrega funcionando', 'USD 3.500'],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, padding: '13px 0', borderBottom: '1px solid var(--linea)' }}>
                    <span style={{ fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, color: 'rgba(242,239,233,0.6)' }}>{k}</span>
                    <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 13, color: 'var(--hueso)', whiteSpace: 'nowrap' }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={s.reveal} data-reveal="" style={{ marginTop: 40, padding: '36px 40px', border: '1.5px solid rgba(47,123,246,0.35)', clipPath: 'polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px)' }}>
            <p className={s.bandNum} style={{ color: 'var(--azul)', marginBottom: 8 }}>Incluido sin cargo — no estaba en el pedido</p>
            <p className={s.sectionSub} style={{ marginBottom: 26, maxWidth: 680 }}>
              Lo incorporamos porque, conociendo cómo va a operar el sistema, son las cuatro cosas que más se usan y que más se extrañarían si faltaran.
            </p>
            {SIN_CARGO.map(({ t, d }) => (
              <div key={t} className="pvHoverRow" style={{ padding: '18px 0 18px 18px', borderBottom: '1px solid var(--linea)' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span style={{ fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 700, fontSize: 15, color: 'var(--hueso)' }}>{t}</span>
                  <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 10, letterSpacing: '0.2em', color: 'var(--azul)', whiteSpace: 'nowrap' }}>SIN CARGO</span>
                </div>
                <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, lineHeight: 1.65, color: '#B4B1AB' }}>{d}</p>
              </div>
            ))}
          </div>

          <div className={s.reveal} data-reveal="" style={{ marginTop: 40 }}>
            <p className={s.bandNum} style={{ marginBottom: 8 }}>Costos que no forman parte de esta inversión</p>
            <p className={s.sectionSub} style={{ marginBottom: 24, maxWidth: 680 }}>Se contratan a nombre de Providus y se facturan directamente a la empresa, sin intermediación de Areté. Si mañana Providus cambia de proveedor tecnológico, las cuentas, los números y los datos siguen siendo suyos.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--linea)' }}>
              {COSTOS_APARTE.map(([k, v]) => (
                <div key={k} className="pvHoverRow" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, padding: '16px 24px', background: '#050505' }}>
                  <span style={{ fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 600, fontSize: 14, color: 'var(--hueso)' }}>{k}</span>
                  <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 12, color: 'var(--ceniza)', whiteSpace: 'nowrap' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 08 Alcance ── */}
      <section className={`${s.section} ${s.sectionAlt}`}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 48 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>08 — Alcance</p>
            <h2 className={s.sectionTitle}>Qué entra<br /><em>y qué no.</em></h2>
            <p className={s.sectionSub}>Tener claro el límite evita malentendidos y promesas que después no se pueden cumplir.</p>
          </div>
          <div className={`${s.reveal} p-grid2`} data-reveal="" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: 'var(--linea)' }}>
            <div className="p-pad" style={{ padding: '40px', background: 'rgba(47,123,246,0.04)', borderTop: '2px solid var(--azul)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
                <span style={{ width: 8, height: 8, background: 'var(--azul)', borderRadius: 1 }} />
                <p style={{ margin: 0, fontFamily: 'var(--f-mono), monospace', fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', color: 'var(--azul-luz)' }}>Incluido</p>
              </div>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {INCLUIDO.map(item => (
                  <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <Check size={12} color="var(--azul)" style={{ flexShrink: 0, marginTop: 4 }} />
                    <span style={{ fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, lineHeight: 1.65, color: 'rgba(242,239,233,0.75)' }}>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-pad" style={{ padding: '40px', background: '#050505', borderTop: '2px solid var(--linea)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
                <span style={{ width: 8, height: 8, background: 'var(--ceniza)', borderRadius: 1 }} />
                <p style={{ margin: 0, fontFamily: 'var(--f-mono), monospace', fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', color: 'var(--ceniza)' }}>Fuera de esta etapa</p>
              </div>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {NO_INCLUIDO.map(item => (
                  <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <span style={{ width: 12, height: 12, flexShrink: 0, marginTop: 4, border: '1px solid rgba(138,138,138,0.3)', borderRadius: 2 }} />
                    <span style={{ fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 14, lineHeight: 1.65, color: 'rgba(242,239,233,0.3)' }}>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── 09 Proceso ── */}
      <section className={s.section} ref={setRef('proceso')}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 64 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>09 — Proceso de implementación</p>
            <h2 className={s.sectionTitle}>Cinco etapas,<br /><em>un mes por módulo.</em></h2>
            <p className={s.sectionSub}>Cada etapa cierra con algo concreto que Providus puede ver y probar. El plazo corre desde que están las definiciones y las cuentas.</p>
          </div>

          <div className={`${s.reveal}`} data-reveal="" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px,1fr))', gap: 1, background: 'var(--linea)', marginBottom: 56 }}>
            {ETAPAS_IMPL.map(e => (
              <div key={e.n} style={{ background: '#050505', padding: '36px 28px' }}>
                <div style={{ width: 44, height: 44, border: '1px solid var(--azul)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24, background: 'rgba(47,123,246,0.06)' }}>
                  <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 11, color: 'var(--azul-luz)', letterSpacing: '0.1em' }}>{e.n}</span>
                </div>
                <h3 style={{ margin: '0 0 12px', fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 700, fontSize: 15, color: 'var(--hueso)', letterSpacing: '-0.02em' }}>{e.t}</h3>
                <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontWeight: 300, fontSize: 13, lineHeight: 1.75, color: 'var(--ceniza)' }}>{e.d}</p>
              </div>
            ))}
          </div>

          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 32 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>Qué necesitamos de Providus para ejecutar</p>
            <p className={s.sectionSub}>Son trámites y definiciones que dependen de Providus. Conviene iniciarlos apenas se confirme el proyecto: los tiempos de verificación de Apple, Google y Meta no se computan dentro del mes de desarrollo.</p>
          </div>
          <div className={`${s.reveal}`} data-reveal="" style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--linea)' }}>
            {NECESITAMOS.map(item => (
              <div key={item.n} style={{ display: 'grid', gridTemplateColumns: '56px 1fr', background: '#050505', gap: 0 }}>
                <div style={{ padding: '22px 16px', borderRight: '1px solid var(--linea)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontFamily: 'var(--f-mono), monospace', fontSize: 11, color: 'var(--azul)', letterSpacing: '0.16em' }}>{item.n}</span>
                </div>
                <div className="p-nec-pad" style={{ padding: '22px 32px' }}>
                  <p style={{ margin: '0 0 4px', fontFamily: 'var(--f-display), Montserrat, sans-serif', fontWeight: 700, fontSize: 14, color: 'var(--hueso)' }}>{item.t}</p>
                  <p style={{ margin: 0, fontFamily: 'var(--f-texto), Spectral, serif', fontSize: 13, lineHeight: 1.7, color: 'var(--ceniza)' }}>{item.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 10 Evolución ── */}
      <section className={`${s.section} ${s.sectionAlt}`}>
        <div className={s.inner}>
          <div className={`${s.sectionLockup} ${s.reveal}`} data-reveal="" style={{ marginBottom: 48 }}>
            <p className={s.kickerLabel} style={{ marginBottom: 14 }}>10 — Evolución posterior</p>
            <h2 className={s.sectionTitle}>Lo que la plataforma<br /><em>habilita después.</em></h2>
            <p className={s.sectionSub}>No forma parte de esta inversión. Las decisiones de arquitectura que tomamos ahora son las que hacen que cada una de estas etapas sea después un agregado y no un sistema nuevo.</p>
          </div>
          <div className={s.reveal} data-reveal=""><ElasticRoadmap items={EVOLUCION} /></div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className={s.ctaBand}>
        <div className={s.inner}>
          {accepted ? (
            <div className={`${s.reveal}`} data-reveal="" style={{ maxWidth: 560, margin: '0 auto', padding: '48px 40px', background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.22)', clipPath: 'polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px)' }}>
              <div style={{ width: 56, height: 56, margin: '0 auto 24px', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center', clipPath: 'polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)' }}>
                <Check size={22} color="#22c55e" />
              </div>
              <h2 className={s.ctaTitle} style={{ fontSize: 'clamp(26px,4vw,42px)' }}>Propuesta aceptada</h2>
              <p className={s.ctaSub}>El equipo de Areté fue notificado. Los contactamos en las próximas horas para coordinar inicio, primer pago y arranque de las definiciones.</p>
            </div>
          ) : (
            <div className={s.reveal} data-reveal="">
              <h2 className={s.ctaTitle}>¿Arrancamos?</h2>
              <p className={s.ctaSub}>Confirmación por escrito y el primer tramo del Módulo 1. Con eso arranca la etapa de definiciones y corre el plazo.</p>
              <div className={s.ctaRow}>
                <button onClick={handleAccept} disabled={accepting || pending} className={s.btnPrimary} style={{ fontSize: 12, padding: '18px 40px', cursor: accepting || pending ? 'wait' : 'pointer', opacity: accepting || pending ? 0.6 : 1 }}>
                  {accepting || pending ? 'Enviando…' : 'Acepto la propuesta'}{!accepting && !pending && <ArrowRight size={14} />}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export function ProvidusClient({ unlocked }: { unlocked: boolean }) {
  if (!unlocked) return <PasswordGate />;
  return <ProposalContent />;
}
