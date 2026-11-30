# Contexto del proyecto Nexus Mobile

Última actualización: 11 de noviembre de 2026.

## 1. Alcance y estado

**Proyecto de prácticas:** Sitio Web e Implementación de herramientas digitales.  
**Empresa:** Nexus Mobile Solutions SAS.  
**Producto:** sitio público de telefonía móvil con catálogo, cotizaciones, panel administrativo y portal de consulta para clientes.

Un visitante consulta equipos y envía una cotización. El equipo de la empresa revisa la solicitud y gestiona el contacto comercial. Los clientes con una cuenta dada de alta por la empresa consultan sus líneas, adendas y trámites. El flujo de venta en línea, desde inventario y carrito hasta pago, envío y facturación, es una etapa futura.

Este documento distingue el código presente en el repositorio, las pruebas realizadas y lo que se confirmó históricamente en los paneles o durante la conversación. Una función implementada en el código puede requerir un despliegue o configuración externa. La última puesta en marcha del dominio fue confirmada por el responsable del proyecto. La publicación del cambio posterior del menú móvil todavía requiere confirmación. No se realizó una auditoría de los paneles de producción para redactar este documento.

## 2. Arquitectura y repositorios

| Capa | Tecnología y función |
| --- | --- |
| Interfaz | React 19, TypeScript, CSS y React Router. Vite sirve el entorno local y genera la compilación estática. |
| Backend | Supabase con PostgreSQL, Data API, Auth, Storage y Edge Functions. |
| Hosting | Netlify sirve el frontend compilado. Las Edge Functions se despliegan por separado en Supabase. |
| Dominio | Neubox y cPanel administran la zona DNS externa. Netlify administra el certificado web de los nombres asociados a su sitio. |
| Control de versiones | Git y GitHub. La configuración local inspeccionada muestra que la rama `Web` sigue a `nexusmobile/Web`. |

- Remoto `origin` histórico: [EdwinAntonio36/Pagina-Web-Nexus](https://github.com/EdwinAntonio36/Pagina-Web-Nexus).
- Remoto `nexusmobile`: [nexusmobilemx/nexusmobile](https://github.com/nexusmobilemx/nexusmobile).
- El repositorio Git está en el directorio superior `Pagina_Web`; la aplicación está en `Nexus-Mobile`. El remoto de seguimiento local no confirma qué repositorio está conectado hoy en Netlify. Revisarlo en el panel antes de depender del despliegue automático.

## 3. Arranque local y estructura del código

Desde `Nexus-Mobile`, usar la versión de Node compatible con el proyecto. Las pruebas de este documento se ejecutaron con Node 22.20.0.

```powershell
npm ci
npm run dev
npm run build
npm run lint
node --test scripts/*.test.mjs
```

Vite indica la URL local, normalmente `http://localhost:5173`. Para revisar el artefacto de producción, ejecutar `npm run preview` después de compilar. `dist/` y `node_modules/` se regeneran y están ignorados por Git.

Crear `.env.local` con la URL y la clave **publicable** del proyecto correcto. Reiniciar Vite después de modificarlas. Para el build en Netlify, configurar esas mismas variables en el contexto correspondiente y volver a desplegar.

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<clave-publicable>
# Opcional para una vista previa de la demo del chatbot:
# VITE_CHAT_DEMO_ENABLED=true
```

Las variables `VITE_*` se incluyen en el código que llega al navegador. Usar solo valores destinados a ser públicos. Obtener claves y secretos en los paneles autorizados. El proyecto Supabase identificado durante la implementación tiene referencia `vbfppignmhrqhzlztowf`. La documentación no contiene contraseñas, claves privadas ni datos de clientes.

| Ruta o carpeta | Responsabilidad |
| --- | --- |
| `src/main.tsx`, `src/App.tsx` | Arranque, rutas, encabezado, pie legal, aviso de almacenamiento y montaje del chat. |
| `/`, `/empresas`, `/faqs`, `/nosotros` | Página inicial con carrusel y soluciones, oferta empresarial, preguntas y presentación de la empresa. |
| `/equipos`, `/equipos/:id` | Listado y ficha de equipo, con filtros por marca, rango de precio, red y capacidad. |
| `/cotizacion` | Captura de datos de contacto, interés y, cuando aplica, equipo y variante. |
| `/clientes`, `/clientes/recuperar` | Acceso del cliente, consultas privadas y cambio o recuperación de contraseña. |
| `/admin` | Acceso administrativo y secciones de cotizaciones, catálogo, carrusel, clientes y documentos legales. |
| `/privacidad`, `/terminos` | Lectura pública de documentos legales. El documento sobre almacenamiento también se abre desde el aviso y pie. |
| `src/components/`, `src/hooks/`, `src/lib/` | Componentes reutilizables, lectura de datos, validaciones, cliente Supabase y transporte del chat. |
| `src/data/`, `src/Celulares/`, `public/` | Datos y recursos locales, incluyendo imágenes, valores legales iniciales y archivos de configuración de Netlify. |
| `scripts/`, `supabase/` | Migración del catálogo, pruebas, SQL, funciones de servidor y guías de operación. |

## 4. Funciones y decisiones de implementación

### Inicio y navegación

- El inicio usa `HomeCarousel` y `Solutions` con una altura que considera el encabezado fijo y el pie legal. El objetivo de diseño es evitar el desplazamiento vertical añadido por el layout del inicio. Verificarlo en dispositivos bajos y con zoom.
- El carrusel cambia cada 6 segundos, ajusta las imágenes sin recortarlas mediante `object-fit: contain` y responde a la preferencia de movimiento reducido. El panel permite administrar el orden y las imágenes. El esquema admite hasta 20 imágenes.
- `Header.tsx` y `App.css` agregaron un botón **Menú** bajo 960 px. Incluye las rutas públicas, Acceso de clientes y Cotizar ahora. Se cierra al elegir un enlace y admite Escape. La corrección compiló localmente. Verificarla en Netlify y en un teléfono.

### Catálogo, imágenes y cotizaciones

- La migración inicial cargó **14 productos** de una hoja publicada. El frontend actual consulta los productos activos en Supabase mediante `useProducts`. Un catálogo vacío se respeta y un fallo de Supabase se informa.
- El catálogo guarda datos comerciales, galerías, capacidades, colores, SIM y especificaciones. El administrador crea, consulta, edita, oculta y elimina productos. El orden se configura en el panel. Los precios se guardan con formato comercial. Para cobrar en línea se necesita modelar importes y moneda y validarlos del lado servidor.
- El bucket público `catalogo` sirve fotos de productos y del carrusel. La carga administrativa admite JPG, PNG y WebP de hasta 5 MB por archivo. Las URLs se guardan al editar el producto. Eliminar una referencia o cancelar una edición puede dejar archivos en Storage. Revisar referencias antes de limpiar archivos.
- El formulario guarda en `cotizaciones` nombre, teléfono, correo, interés, mensaje y datos opcionales del producto. La base asigna ID, fecha y estado inicial. Los estados del panel son `pendiente`, `contactada`, `atendida` y `cancelada`. El panel permite filtrar, cambiar estado y eliminar con confirmación. Se confirmó la recepción de una solicitud de prueba. La solicitud no constituye un pedido ni activa un pago.

### Portal y administración

- El administrador inicia sesión mediante Supabase Auth. La pertenencia a `public.administradores` controla las operaciones administrativas. El alta de clientes ocurre en el panel. El cliente entra con RFC y contraseña y solo consulta sus propios registros.
- El administrador puede activar o desactivar cuentas y gestionar líneas, adendas y trámites. Las adendas son fichas con texto y estado. La gestión de documentos privados y descargas sigue pendiente.
- El portal cuenta con validaciones, límites de intentos de acceso y recuperación, y flujo de cambio de contraseña. Se probó el acceso inicial. Sigue pendiente comprobar el correo de recuperación y el aislamiento entre cuentas en el entorno de producción.
- Para carga masiva de clientes, diseñar un proceso administrativo que coordine Supabase Auth y el perfil, con validación de duplicados y reporte de errores. Insertar solo filas SQL en `clientes` no crea credenciales.

### Documentos legales y chatbot

- El panel administra privacidad, términos y almacenamiento con borrador, vista previa, publicación e historial. La publicación verifica el rol y la revisión esperada. El público lee la versión publicada. Los textos se muestran como texto estructurado sin interpretar HTML.
- El aviso de almacenamiento guarda el acuse en `localStorage`. El cliente de Supabase usa la configuración predeterminada para conservar la sesión de autenticación en el navegador. No se implementó una plataforma de analítica o publicidad. Revisar los textos conforme al uso real y verificar qué versión se publicó.
- `ChatDemo.tsx` y `chatTransport.ts` implementan respuestas locales y enlaces reales al catálogo, cotización y portal. Se muestra en desarrollo, se puede habilitar explícitamente para una vista previa y se oculta en áreas privadas. Los mensajes permanecen en memoria. No hay conversaciones guardadas ni conexión con LeadInbox. Se revisó su documentación pública, pero quedó por confirmar con el proveedor la disponibilidad de un widget o una API para chat web.

## 5. Supabase

### Tablas, permisos y funciones

| Recursos | Uso y acceso previsto |
| --- | --- |
| `administradores` | Relaciona el UID de Auth con el permiso administrativo. |
| `cotizaciones` | Inserción pública limitada a campos del formulario. Consulta, actualización de estado y eliminación con permiso administrativo. |
| `productos`, `carrusel_inicio` | Lectura pública de contenido publicado. El catálogo filtra productos activos. Escritura administrativa. |
| `clientes`, `cliente_lineas`, `cliente_adendas`, `cliente_tramites` | Perfil y registros privados vinculados al cliente. Las políticas RLS limitan los datos al usuario activo que corresponda y habilitan gestión administrativa. |
| `portal_intentos`, `portal_admitir_intento` | Control de intentos de acceso y recuperación desde el backend. |
| `documentos_legales`, `documentos_legales_borrador`, `documentos_legales_historial` | Lectura pública de versiones publicadas. Borradores e historial administrativos. Publicación por `publicar_documento_legal`. |
| Storage `catalogo` | Lectura pública de imágenes del sitio y carga administrativa. Mantener aquí solo material público. |

- `supabase/functions/admin-create-client` valida el JWT y el rol administrativo antes de usar Auth Admin. Si falla la creación del perfil, intenta revertir el usuario de Auth recién creado.
- `supabase/functions/portal-access` admite inicio y recuperación. Valida la solicitud, limita intentos y obtiene el correo a partir del perfil asociado al RFC. Los secretos de servicio se usan exclusivamente en funciones de servidor.
- Durante la puesta en marcha se confirmó el despliegue de ambas funciones con `--no-verify-jwt`. El acceso inicial del portal necesita admitir peticiones sin sesión y el alta administrativa verifica el JWT y el rol dentro de la función. Si se cambian las funciones, revisar su configuración y desplegarlas de nuevo.

### SQL y configuración

| Archivo en `supabase/` | Propósito |
| --- | --- |
| `cotizaciones-permisos.sql` | Defaults, RLS y validación de inserciones. Requiere la tabla preexistente. |
| `admin-permisos.sql`, `cambiar-administrador.sql` | Permisos y referencias históricas para administración. Revisar UIDs y efectos antes de usar. El archivo inicial contiene el UID original. |
| `01-catalogo-esquema.sql`, `02-importar-catalogo.sql` | Esquema y captura inicial. La importación agrega IDs nuevos y no sobrescribe los existentes. |
| `03-catalogo-storage.sql`, `04-carrusel-inicio.sql` | Bucket público de imágenes y datos editables del carrusel. |
| `05-portal-clientes.sql`, `06-documentos-legales.sql` | Esquema, políticas y funciones para el portal y el editor legal. |
| `07-eliminar-cotizaciones.sql` | Permiso administrativo para borrar cotizaciones. |
| `tests/portal-permisos.sql`, `tests/legal-permisos.sql` | Pruebas SQL con rollback. Ejecutarlas y registrar los resultados en el entorno apropiado. |

El SQL actual funciona como un conjunto de scripts operativos, con dependencias y supuestos históricos. Antes de aplicarlos a un proyecto existente, revisar qué se ejecutó y qué permisos están activos. El esquema de una instalación nueva debe incluir la creación de `cotizaciones` y el administrador correcto. El orden importa, ya que `cotizaciones-permisos.sql` revoca permisos y los scripts administrativos conceden otros después.

Para recuperar contraseña en producción, revisar **Authentication → URL Configuration**, la URL de recuperación del dominio definitivo, el secreto `PORTAL_SITE_URL` y SMTP para destinatarios reales. La guía del portal todavía incluye el dominio anterior. Revisar también que el alta pública esté desactivada si se conserva el modelo de alta por administrador. Las claves de servicio, contraseñas y credenciales SMTP deben permanecer en los servicios que las usan.

## 6. Netlify, DNS y HTTPS

- Proyecto de Netlify usado durante la puesta en marcha: `nexusmobile123`. URL de referencia: [nexusmobile123.netlify.app](https://nexusmobile123.netlify.app/). Se configuró `Web` como rama de producción. Confirmar el repositorio conectado y el último commit publicado en el panel.
- Configuración observada en el repositorio con carpeta superior: base `Nexus-Mobile`, comando `npm run build`, salida final `Nexus-Mobile/dist` relativa al repositorio (`dist` relativa a la base). Si cambia la estructura del repositorio, comprobar que Netlify siga publicando la carpeta generada.
- `public/_redirects` sirve `index.html` con 200 para rutas del SPA abiertas directamente. `public/_headers` configura encabezados básicos de seguridad, incluyendo protección contra iframes, `nosniff` y una política CSP limitada.
- Dominio principal elegido: [www.nexusmobile.mx](https://www.nexusmobile.mx/). Netlify tiene configurado el dominio sin `www` como redirección al principal.

| Registro de `nexusmobile.mx` | Configuración observada tras editar cPanel |
| --- | --- |
| A del dominio raíz | `75.2.60.5`, según los valores que mostró Netlify para este sitio. |
| CNAME de `www` | `nexusmobile123.netlify.app`. |
| MX del dominio raíz | Prioridad 0, destino `mail.nexusmobile.mx`. |
| A de `mail` y `ftp` | `65.99.225.160` en Neubox. |

La transición falló inicialmente porque el raíz seguía en Neubox y Netlify no pudo renovar el certificado para la pareja de nombres. En un momento, los servidores públicos de Neubox también devolvieron registros anteriores a los que mostraba cPanel. El responsable confirmó posteriormente que el dominio quedó operativo. Si reaparece el problema, comparar DNS público con cPanel, verificar ambos nombres en **Domain management** y revisar el certificado en **HTTPS** antes de cambiar más registros. El SRV `_caldavs._tcp` observado apuntaba al dominio raíz. Si usan calendarios de cPanel, confirmar su destino con Neubox.

`miplancelular.mx` fue un dominio de prueba. El responsable indicó que restauró el A web a `65.99.225.160` y el CNAME de `www` a `miplancelular.mx`. Los registros de correo ya se habían separado. Si reaparece en Netlify, distinguir entre un alias activo y un nombre histórico en un certificado anterior. El contacto de privacidad publicado debe verificarse antes de retirar el correo del dominio anterior.

## 7. Integraciones y pendientes

| Prioridad | Siguiente trabajo |
| --- | --- |
| Operación inmediata | Confirmar commit publicado, navegación móvil, cotización, administración y portal desde el dominio final. Probar recepción y envío de correo del dominio tras el cambio de DNS. |
| Portal | Configurar y probar recuperación con SMTP y URL correctos. Probar aislamiento con dos cuentas y una cuenta desactivada. Definir sincronización privada de Sheets con IDs estables y reglas de actualización. |
| Precios por Excel | Implementado localmente el 18/11/2026 en AdminCatalog → Actualizar precios desde Excel. `AdminPriceImport.tsx` lee PREPAGO con `read-excel-file`, revisa precios y vincula variantes; `priceImport.ts` valida y prepara el lote. Requiere ejecutar `supabase/08-importar-precios.sql` una vez en remoto. RPC atómica con validación de administrador, comprobación de cambios concurrentes, idempotencia, vinculaciones persistentes y auditoría. Guía: `supabase/IMPORTAR-PRECIOS.md`. No se ha desplegado ni modificado ningún precio remoto durante la implementación. |
| Chatbot externo | Solicitar al proveedor widget o API de chat web, requisitos de dominios, autenticación, privacidad y, si aplica, webhooks. Integrar solo cuando se confirme el flujo. |
| Seguridad y calidad | Revisar protección contra spam del formulario público, respaldos y restauración, textos legales y derechos de privacidad, accesibilidad, rendimiento y SEO. Definir métricas de cotizaciones y conversiones. |
| Comercio electrónico | Definir inventario, promociones, carrito, checkout, pedidos, envíos, devoluciones y atención postventa. Después evaluar pasarelas, confirmación por webhook, facturación, conciliación y seguridad de pagos. |

## 8. Pruebas y mantenimiento

- El 11 de noviembre de 2026, `node --test scripts/*.test.mjs` pasó **27 de 27 pruebas** de catálogo, imágenes, chat de demostración, documentos legales y portal. Son pruebas locales. Las SQL y la verificación de servicios en producción requieren su propio registro.
- La compilación posterior al cambio del menú móvil pasó. En aquella revisión, Oxlint mostró dos advertencias existentes en `Admin.tsx` y Vite avisó sobre el tamaño del paquete JavaScript.
- Para una revisión manual, abrir una ventana privada, consultar un equipo y su variante, enviar una cotización controlada, verificarla desde el panel y probar un cliente con datos ficticios. Probar URL directa y menú en móvil, además de estados de error y sesión expirada. Evitar usar datos reales en pruebas.
- Después de cambiar frontend o variables, comprobar el deploy de Netlify y la ruta afectada. Después de cambiar funciones, comprobar su versión en Supabase y probar el flujo con los permisos correspondientes. Para cambios DNS, verificar ambos nombres web y los servicios del dominio afectados.

### Guías del repositorio

- [Migración del catálogo](supabase/MIGRAR-CATALOGO.md), [imágenes](supabase/IMAGENES-CATALOGO.md) y [captura inicial](supabase/catalogo-snapshot.json).
- [Puesta en marcha del portal](supabase/PORTAL-CLIENTES.md).
- [Editor legal](supabase/DOCUMENTOS-LEGALES.md) y [pendientes de revisión legal](LEGAL-PENDIENTES.md).
- [Demo del chatbot](CHAT-DEMO.md).

El informe académico de prácticas se mantiene en Word. El AE, jefe directo en la empresa, supervisó el proyecto. La AI recibió los reportes de avance. Este Markdown sirve como referencia técnica para continuar el trabajo y debe actualizarse cuando cambien el alcance, los despliegues o las comprobaciones de producción.

### Validación de la importación de precios (18/11/2026)

- Excel completo leído: cuatro hojas, 771 filas en PREPAGO, 765 válidas y seis bloqueadas por duplicidad de modelo. Se requiere revisión manual de vinculaciones iniciales. No se infieren capacidades ni se aplican fechas de vigencia.
- `npm run build` correcto; 31 pruebas de `scripts/*.test.mjs` correctas, incluyendo ejecución de la RPC en PostgreSQL local con PGlite (solo dependencia de desarrollo). `npm run lint` conserva las dos advertencias preexistentes de Admin.tsx.
- El importador limpia precios tachados/mensualidades de variantes importadas y del producto general, preservando los valores efectivos de las demás capacidades. La selección es explícita y se confirma antes de enviar.
- La auditoría de npm detectó avisos preexistentes en Vite y source-map-js; no se actualizaron esas dependencias como parte de esta función. La activación en Supabase, revisión visual con sesión administrativa y prueba de un lote real quedan a cargo del despliegue.
