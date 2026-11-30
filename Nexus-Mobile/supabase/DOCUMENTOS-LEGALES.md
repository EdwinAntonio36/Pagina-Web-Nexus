# Edición de documentos legales

1. Ejecutar `06-documentos-legales.sql` completo en SQL Editor.
   Ejecutar `tests/legal-permisos.sql` para verificar los accesos y la publicación;
   la prueba revierte sus cambios al terminar y debe completarse sin errores.
2. Recargar `/admin` y abrir Documentos legales.
3. Seleccionar Privacidad, Términos o Cookies, editar el título y el contenido.
4. Guardar borrador y revisar Vista previa.
5. Publicar documento para cambiar la versión pública.
6. Recargar `/privacidad`, `/terminos` o el sitio para consultar los nuevos textos.

No requiere volver a publicar funciones Edge. La primera instalación del código
sí requiere desplegar la página en Netlify. Las posteriores ediciones de texto
se guardan en Supabase sin recompilar el sitio.

Los textos iniciales son una captura de la versión existente y se guardan como
borradores privados. Hasta publicar desde el panel, las páginas conservan sus
textos iniciales con la indicación de revisión. El SQL se puede repetir sin
sobrescribir borradores ni versiones publicadas.

Un visitante solo puede leer `documentos_legales`. Solo administradores consultan
y editan `documentos_legales_borrador` y consultan el historial. La función de
publicación comprueba el administrador en el servidor, verifica la revisión del
borrador y registra una versión con fecha y autor. Los borradores tienen control
de concurrencia: una actualización antigua no sobrescribe cambios de otra persona.

El editor admite párrafos, encabezados `## ` y listas `- `. No ejecuta HTML ni
scripts. Restaurar una versión histórica carga su texto en el editor, sin
publicarlo inmediatamente. El panel muestra las últimas 20 publicaciones; el
historial completo permanece en la base.

Cambiar el texto de cookies no configura consentimiento técnico ni añade/bloquea
rastreadores. El resumen breve del aviso continúa describiendo el comportamiento
técnico actual; aquí se modifica la explicación detallada que abre Más información.
Las prácticas reales y los textos deben coincidir, con revisión del responsable.

Si Supabase no está disponible se informa que no puede consultarse la versión
vigente, sin mostrar una política antigua como si fuera actual. Antes de instalar
la tabla, o si aún no existe publicación, se utiliza el texto inicial incluido
en el código. Privacidad y términos iniciales siguen identificados para revisión.
