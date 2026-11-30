# Preguntas frecuentes editables

Ejecuta una vez `10-contenido-faqs.sql` en SQL Editor del proyecto de Supabase. Requiere los permisos administrativos existentes; no requiere Storage ni Edge Functions. El script conserva las preguntas existentes si se ejecuta de nuevo.

En Administración → Preguntas frecuentes:

1. Pulsa **Agregar pregunta** o modifica una pregunta existente.
2. Completa pregunta y respuesta. Puedes usar saltos de línea en la respuesta; no se interpreta HTML.
3. Usa **Subir** y **Bajar** para ordenar o **Eliminar pregunta** para retirarla.
4. Pulsa **Guardar preguntas** para publicar el conjunto. Las eliminaciones también se aplican al guardar.
5. Recarga la página de preguntas frecuentes para revisar el resultado.

Máximo 100 preguntas, 300 caracteres por pregunta y 5000 por respuesta. Se permite guardar una lista vacía; la página seguirá mostrando su encabezado y enlace de contacto. Los textos generales de encabezado y contacto conservan su contenido actual.

**Descartar cambios** recupera lo guardado. **Recargar datos** obtiene la versión actual del servidor. Si alguien guardó desde otra sesión, se cancela la actualización para evitar sobrescribirla; recarga antes de editar nuevamente.

La tabla `contenido_faqs` tiene lectura pública y escritura restringida a administradores mediante RLS. Si no se puede leer la tabla o su contenido es inválido, la página muestra las cinco preguntas originales. Una lista vacía válida no activa ese respaldo.

Verificación: `node --test scripts/faq-content.test.mjs` comprueba validación, permisos en PostgreSQL local y conflictos de revisión. La ejecución local no despliega el SQL ni cambia los datos remotos.
