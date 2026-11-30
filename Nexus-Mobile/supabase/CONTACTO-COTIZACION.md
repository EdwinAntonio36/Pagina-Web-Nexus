# Contacto editable de Cotización

Ejecutar una vez `11-contacto-cotizacion.sql` en Supabase SQL Editor, después de configurar administradores. Conserva los datos actuales y no sobrescribe modificaciones si se ejecuta otra vez.

En Administración → Contacto de cotización se editan únicamente correo, teléfono y dirección de sucursal. Pulsar **Guardar contacto** y recargar Cotización para ver los cambios. **Descartar cambios** recupera la última versión guardada; **Recargar datos** obtiene la versión del servidor.

Esto no modifica el formulario, los títulos, las etiquetas, el diseño, los datos de otras páginas ni el destino de las solicitudes. No se necesita desplegar Edge Functions. La tabla `contacto_cotizacion` permite lectura pública y actualización solo a administradores mediante RLS. La comprobación de revisión evita sobrescribir una edición concurrente.

Los tres campos son obligatorios, con validación de formato de correo y teléfono. El contenido original sirve como respaldo si no se puede consultar la tabla o los datos recibidos son inválidos.

Pruebas: `node --test scripts/quote-contact.test.mjs`, validación y permisos mediante PostgreSQL local. No se ejecuta SQL remoto durante estas pruebas.
