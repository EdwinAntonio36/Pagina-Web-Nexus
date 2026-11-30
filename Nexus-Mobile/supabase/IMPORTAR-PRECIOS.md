# Importación de precios desde Excel

## Activación (una sola vez)

1. Abre el proyecto correcto en Supabase → SQL Editor.
2. Ejecuta el contenido completo de `08-importar-precios.sql`, después del esquema de catálogo y permisos de administradores existentes.
3. Inicia la aplicación con `npm run dev`, o publica los cambios en el repositorio conectado a Netlify.
4. Entra como administrador → Productos → Actualizar precios desde Excel.

No requiere nuevas claves, buckets ni despliegue de Edge Functions. El SQL crea dos tablas protegidas con RLS y una función RPC que comprueba el administrador. La instalación local de este código no ejecuta el SQL en el proyecto remoto.

## Uso

- **Actualizar precios vinculados** aplica, tras confirmar, las filas válidas con relaciones guardadas previamente. Abarca todo el archivo y no depende del filtro ni de las casillas. Omite relaciones modificadas en la revisión y todos los candidatos que compartan destino. Las sugerencias nuevas requieren confirmación manual. Usa la misma RPC e historial; no necesita ejecutar SQL adicional.

- Selecciona o arrastra un `.xlsx` de hasta 5 MB. Se identifica la hoja PREPAGO por nombre, independientemente de su posición. Se ignoran las demás hojas para actualizar precios.
- Se busca la cabecera PRECIO PÚBLICO PROMOCIÓN CON IVA, tolerando acentos, espacios y saltos de línea. MARCA y MODELO son obligatorios; tecnología y SAP sirven como información de origen.
- Revisa producto y capacidad en cada fila. Las coincidencias automáticas son deliberadamente estrictas; las vinculaciones manuales confirmadas se recuerdan por marca/modelo/tecnología. Un modelo renombrado requiere nueva revisión.
- Selecciona únicamente los precios que deseas aplicar. Puedes usar el buscador y seleccionar todas las vinculadas. La selección abarca todas las páginas, no solo la página visible.
- Confirma el lote. No se crean productos ni se modifican filas sin seleccionar. Los productos ocultos se identifican como tales.
- Consulta las últimas diez importaciones para ver archivo, fecha, usuario, destinos y precios anteriores/nuevos. La base conserva todo el historial, incluyendo instantáneas completas de precios y capacidades antes y después. Las correcciones se realizan desde el editor de productos o con otra importación revisada; no hay restauración automática.

## Reglas de precios y protección de datos

- Importes positivos hasta $1,000,000 y dos decimales. Se rechazan textos, negativos, ceros y formatos numéricos ambiguos.
- Los modelos repetidos (misma marca/modelo/tecnología) se bloquean para evitar elegir un SKU o promoción incorrecta, incluso si sus precios coinciden. Es necesario aclararlos en el archivo antes de importarlos.
- Dos filas seleccionadas no pueden apuntar a la misma capacidad. Una capacidad no identificada nunca se deduce por aproximación.
- La primera capacidad fija también el precio general. Los precios tachados y mensualidades de las variantes seleccionadas, así como los generales, se limpian: no se recalculan planes de financiación. Las demás capacidades conservan sus valores efectivos. Esto también aplica a una fila seleccionada cuyo importe coincida con el actual.
- Si un producto cambió desde la vista previa, se cancela todo el lote y se solicita cargar de nuevo el archivo. Los cambios, vinculaciones e historial se guardan en una sola transacción.
- Ante una respuesta perdida se conserva el identificador del envío para reintentar sin aplicar dos veces. No cerrar la pantalla mientras el envío esté pendiente. Si se cerró, comprobar el historial antes de volver a importar.
- El archivo completo se procesa en el navegador y no se almacena en Supabase. Solo se envían las filas seleccionadas, nombre y huella SHA-256 del archivo y las instantáneas de precios necesarias para validar y auditar.
- El formato del proveedor debe mantenerse. No se interpretan periodos de vigencia ni se programa una actualización futura: el administrador revisa que la lista sea la que corresponde aplicar hoy.

## Verificación

`node --test scripts/price-import.test.mjs` comprueba lector, importes, coincidencias y la función SQL en PostgreSQL local (PGlite), incluidos permisos, atomicidad, datos obsoletos e idempotencia.

El Excel completo proporcionado se leyó correctamente: cuatro hojas, 771 filas de producto en PREPAGO; 765 válidas y seis bloqueadas por duplicidad de modelo. La verificación no modificó precios en Supabase.
