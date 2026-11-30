# Contenido editable de Empresas

Ejecutar una vez `09-contenido-empresas.sql` en SQL Editor del proyecto. Requiere la tabla de administradores ya utilizada por el panel. El script conserva datos existentes al repetirse. No requiere Edge Functions ni claves nuevas.

En Administración → Empresas se editan textos de portada y botones, fondo principal, cuatro servicios (títulos, descripciones e imágenes de sus ventanas) y cuatro soluciones. Los pequeños iconos de servicios mantienen su diseño actual.

Las imágenes se seleccionan desde el dispositivo (JPG, PNG o WebP, hasta 5 MB). Se reutilizan el bucket y los permisos de Storage del catálogo. Subir un archivo no publica el contenido: pulsar **Guardar Empresas** y recargar la página pública. **Quitar** elimina la referencia de la página al guardar, no el archivo de Storage. Las imágenes subidas y descartadas permanecen en Storage para revisión manual.

**Descartar cambios** recupera la última versión guardada. **Recargar datos** consulta la versión del servidor. Si otro administrador guardó durante la edición, el guardado se cancela para no sobrescribir su trabajo; recargar y volver a aplicar los cambios necesarios.

La tabla `contenido_empresas` tiene lectura pública y actualización restringida por RLS a administradores. La página pública conserva el contenido original si no se puede cargar la tabla o los datos son inválidos. El texto se renderiza como texto, no como HTML.

Verificación local: `node --test scripts/business-content.test.mjs` valida el contenido y comprueba permisos y revisiones con PostgreSQL local. El SQL remoto y la publicación en Netlify son pasos independientes.
