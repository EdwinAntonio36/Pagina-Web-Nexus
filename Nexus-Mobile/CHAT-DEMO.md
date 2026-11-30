# Base del chat

Se muestra una burbuja en las páginas públicas durante `npm run dev`.
No se muestra en `/admin` ni en `/clientes` y sus subrutas.

El título y el aviso identifican claramente la demostración. Las respuestas son
locales, fijas y no consultan catálogo, líneas, precios ni servicios externos.
Los enlaces a catálogo, portal y cotización llevan a funciones reales del sitio.
No se crean solicitudes ni se transfieren conversaciones desde la simulación.

La conversación solo permanece en memoria mientras está montado el componente;
no usa cookies, localStorage, Supabase ni analítica. Recargar, pulsar Limpiar chat
o entrar a una sección privada descarta la conversación. No usar datos reales.

## Publicación

La demostración está oculta en producción de forma predeterminada. Si se necesita
una vista previa publicada para el dueño, establecer `VITE_CHAT_DEMO_ENABLED=true`
en el contexto deseado de Netlify y desplegar. Conservar la etiqueta Demo.
No se debe retirar esa etiqueta hasta implementar y probar una integración real.

## Conexión futura

`src/lib/chatTransport.ts` define el adaptador `send(text, signal)`, que recibe
un mensaje y devuelve texto y acciones internas. Actualmente implementa una
simulación cancelable. Cuando exista documentación del proveedor, reemplazarlo
por llamadas a una función del servidor con sesiones, límites y manejo de errores.
Las claves privadas irán en secretos del backend; nunca en variables VITE_*.

Validar autenticación de visitantes, firma de webhooks, retención de conversaciones,
dominios, uso de cookies y autorización del envío de datos antes de activarlo.
Actualizar privacidad/cookies si el servicio introduce tratamientos adicionales.
Si se recibe un widget completo, sustituir este componente por el del proveedor,
sin añadir dos chats al mismo tiempo.
