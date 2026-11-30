# Manual de usuario
# Actualización de precios desde Excel — Nexus Mobile

Versión: 18 de noviembre de 2026  
Dirigido a: personal autorizado para administrar el catálogo.

## 1. ¿Para qué sirve?

Esta herramienta permite actualizar los precios de equipos existentes en el catálogo utilizando el archivo Excel del proveedor. Antes de guardar, muestra los precios actuales y nuevos para que el administrador decida cuáles aplicar.

**Cargar el Excel no cambia los precios. Los cambios se guardan únicamente después de seleccionar las filas, pulsar Confirmar y aceptar el aviso.**

No es necesario instalar Excel, acceder a Supabase ni ejecutar comandos para realizar las actualizaciones habituales. Se necesita un navegador, conexión a internet, una cuenta administrativa y que la función esté habilitada en el sitio.

## 2. Preparar el archivo

Comprueba que:

- El archivo tenga extensión `.xlsx` y no supere los 5 MB.
- Sea la lista de precios que corresponde utilizar en la fecha de la actualización.
- Contenga una hoja llamada **PREPAGO**. Puede estar en cualquier posición y el archivo puede incluir otras hojas.
- Incluya las columnas **MARCA**, **MODELO** y **PRECIO PÚBLICO PROMOCIÓN CON IVA**.

El sistema toma los precios de esa hoja y columna. Las demás hojas no se utilizan para actualizar el catálogo. No es necesario eliminarlas.

La herramienta no revisa automáticamente las fechas de vigencia ni programa promociones futuras. La persona responsable debe confirmar que los importes estén vigentes.

## 3. Entrar a la herramienta

1. Abre la página de Nexus Mobile e ingresa al panel de administrador con tus credenciales.
2. Entra en **Productos**.
3. Pulsa **Actualizar precios desde Excel**.

Si estabas editando un producto, guarda o cancela esa edición antes de abrir el importador.

## 4. Cargar el Excel

1. Pulsa el selector de archivos y elige el Excel. También puedes arrastrarlo sobre el recuadro de carga.
2. Espera mientras aparece el mensaje **Procesando…**.
3. Al terminar, comprueba el nombre del archivo y revisa la tabla.

El resumen indica cuántas filas se detectaron, cuántas tienen un producto vinculado y cuántas están seleccionadas para aplicar. Que una fila esté vinculada no significa que ya esté seleccionada o guardada.

## 5. Entender la tabla

| Elemento | Significado |
| --- | --- |
| Aplicar | Casilla para incluir esa fila en la actualización. |
| Modelo del Excel | Nombre recibido del proveedor, marca, número de fila y clave SAP, si existe. |
| Producto y capacidad | Equipo de tu catálogo al que se asignará el precio. |
| Actual | Precio que tiene actualmente ese producto o capacidad. Un guion indica que no se ha elegido un destino. |
| Nuevo | Precio leído del Excel, con IVA. |
| Sin vincular / ignorar | La fila no tiene un producto asignado y no se puede seleccionar. |

La tabla muestra hasta 40 filas por página. Usa **Anterior** y **Siguiente** para recorrerla. En pantallas pequeñas puedes desplazar la tabla horizontalmente para consultar las demás columnas.

El campo **Buscar modelo o clave SAP** permite localizar equipos. También admite búsquedas por marca.

## 6. Vincular un equipo con el catálogo

Vincular significa indicar qué producto y capacidad de la página corresponden a una fila del Excel.

1. Localiza el modelo que deseas actualizar.
2. Abre el desplegable **Sin vincular / ignorar**.
3. Selecciona el producto y la capacidad exactos, por ejemplo, **Equipo X · 256 GB**.
4. Comprueba que aparezca el precio actual.
5. Revisa nuevamente el modelo, la capacidad y la tecnología antes de marcar la casilla.

**Ejemplo ilustrativo:** si el Excel contiene un equipo de 256 GB, debes vincularlo con la variante de 256 GB del catálogo, aunque exista otra de 128 GB con un nombre parecido.

Si el equipo no existe en tu catálogo, déjalo en **Sin vincular / ignorar**. Esta herramienta no crea productos ni capacidades; estos se agregan desde el editor de productos. Después puedes volver a cargar el Excel.

Los productos marcados como **(oculto)** también pueden actualizarse, pero la importación no los vuelve visibles al público.

Algunas relaciones pueden aparecer propuestas automáticamente o recuperadas de una importación anterior. Revísalas antes de seleccionarlas. Las vinculaciones se guardan al confirmar una importación exitosa, no al elegir una opción en el desplegable.

## 7. Seleccionar los precios

Después de vincular un equipo válido, se habilita su casilla de la izquierda.

- Marca la casilla para incluirlo en la actualización.
- Desmárcala para conservarlo sin cambios.
- Usa **Seleccionar vinculadas** para marcar todas las filas válidas que tengan destino.
- Usa **Quitar selección** para desmarcar todas las filas.

**Seleccionar vinculadas abarca todo el archivo, incluso filas de otras páginas o que no aparecen por el filtro de búsqueda.** Comprueba el contador antes de continuar.

Si cambias el producto de una fila que ya estaba marcada, la casilla se desmarca para que revises el nuevo destino y lo selecciones otra vez.

Para la primera prueba, se recomienda seleccionar un solo equipo. Dos filas no pueden actualizar la misma capacidad en una misma importación.

## 8. Confirmar la actualización

Antes de guardar, revisa:

- Que el archivo y sus precios sean los correctos.
- Que cada modelo corresponda al producto y capacidad seleccionados.
- Que la cantidad indicada en **Confirmar N precios** sea la esperada.

Después:

1. Pulsa **Confirmar N precios**.
2. Lee el aviso y acepta si estás de acuerdo.
3. Mantén abierta la pantalla mientras se procesa el envío.
4. Espera el mensaje **Importación completada: N precios procesados**.

### Efectos sobre los precios y promociones

La actualización aplica los precios seleccionados. Cuando se actualiza la primera capacidad de un producto, su precio se utiliza también como precio general del equipo.

**Se retiran los precios tachados y las mensualidades anteriores de las variantes importadas, así como los generales del producto.** Esto evita mostrar promociones antiguas junto al nuevo importe. Los valores efectivos de las demás capacidades se conservan. Si necesitas mostrar nuevas mensualidades o precios tachados, configúralos después desde el editor de productos.

Esta limpieza también ocurre si seleccionas una fila cuyo nuevo precio coincide con el actual. No se calculan mensualidades automáticamente.

El guardado aplica el lote completo o lo cancela si falla una validación. No se crean equipos nuevos ni se cambia su visibilidad.

## 9. Comprobar el resultado

1. Consulta **Últimas importaciones**, al final de la pantalla.
2. Abre el registro correspondiente para revisar fecha, archivo, cantidad de precios, identificador del administrador y los importes anteriores y nuevos.
3. Pulsa **Volver al catálogo**.
4. Abre el producto actualizado y comprueba su precio y capacidad.
5. Recarga la página pública y verifica cómo lo verá el cliente.

La pantalla muestra las diez importaciones más recientes. **Actualizar historial** vuelve a consultar los registros; no vuelve a aplicar precios.

## 10. Cuando llegue el siguiente Excel

### Actualizar con un solo botón

Después de cargar el archivo, puedes pulsar **Actualizar precios vinculados**. El contador indica las filas aptas que tienen vinculaciones confirmadas en importaciones anteriores. Revisa la cantidad y acepta la confirmación para aplicar los precios y registrar el historial.

Este botón utiliza todo el archivo, independientemente de las casillas marcadas y del filtro de búsqueda. Omite equipos sin una relación guardada válida, precios inválidos, filas duplicadas, destinos en conflicto y relaciones que hayas modificado durante la revisión. No adivina nuevas vinculaciones. La primera importación de un equipo se confirma mediante el modo manual.

Las reglas sobre precios tachados, mensualidades, capacidad principal y reintentos son las mismas de la importación manual. También se procesan importes iguales al actual, por lo que se aplica la limpieza de promociones descrita anteriormente. Si prefieres actualizar solo algunos equipos, usa **Revisión manual** y **Confirmar N precios**.

Repite la carga con el nuevo archivo. Las vinculaciones confirmadas anteriormente se recuperarán cuando coincidan la marca, el modelo y la tecnología del origen y siga existiendo el destino.

Revisa los precios, completa las relaciones nuevas y selecciona lo que deseas actualizar. El sistema no confirma automáticamente ninguna fila. Si el proveedor cambia el nombre de un modelo, puede ser necesario vincularlo otra vez.

## 11. Mensajes y soluciones

| Situación | Qué hacer |
| --- | --- |
| No puedo marcar la casilla. | Selecciona primero un producto y capacidad. Si la fila muestra un error, corrige su causa y vuelve a cargar el archivo. Durante un envío las casillas también se bloquean. |
| El equipo no aparece en el desplegable. | Comprueba que exista en Productos y que tenga la capacidad necesaria. No elijas otro equipo solo para habilitar la casilla. |
| No se encuentra PREPAGO o una columna requerida. | Comprueba el formato del archivo y los encabezados. Solicita al responsable una lista compatible si el proveedor cambió su estructura. |
| Precio vacío o inválido. | Revisa el importe de origen. Debe ser un número positivo, de hasta $1,000,000, con un máximo de dos decimales. No sustituyas un precio desconocido por cero. |
| Modelo repetido en el Excel. | Hay varias filas con la misma marca, modelo y tecnología. Confirma con el responsable cuál corresponde. Prepara una copia corregida cuando se aclare la duplicidad y conserva el original. No elimines filas al azar. |
| Hay dos filas seleccionadas para el mismo destino. | Desmarca una o corrige las vinculaciones. Cada producto y capacidad solo puede recibir un precio en el lote. |
| El producto cambió desde la vista previa. | Alguien modificó sus precios o capacidades después de cargar el archivo. Vuelve a cargarlo, revisa los valores actuales y selecciona nuevamente. |
| Aparece Reintentar envío. | Recupera la conexión y pulsa ese botón. El sistema reutiliza el mismo envío para evitar duplicarlo. No cierres la pantalla mientras se resuelve. |
| Cerré la pantalla sin saber si se guardó. | Consulta el historial y los precios del producto antes de iniciar otra importación. |
| No se pueden cargar vinculaciones o historial. | Comprueba la conexión y tu acceso administrativo. Si persiste, informa al responsable técnico y comparte el mensaje, sin contraseñas. |
| No veo los cambios en la página pública. | Recarga la página y verifica que estés viendo el producto y la capacidad actualizados. Revisa también que el equipo esté visible en el catálogo. |

## 12. Cancelar o corregir

**Antes de confirmar:** puedes quitar las selecciones o pulsar **Volver al catálogo** y aceptar que se descarte la revisión. Los precios no se modifican por cargar o revisar un archivo. Si cargas otro Excel, se te pedirá reemplazar la revisión actual.

**Después de confirmar:** no existe un botón de deshacer. Consulta los valores anteriores en el historial y corrige el producto desde su editor, o realiza otra importación con los precios correctos. Si se retiraron mensualidades o precios tachados, también debes revisar esos campos.

## 13. Resumen para uso diario

**Entrar al panel → Productos → Cargar Excel → Revisar vinculaciones → Marcar filas → Confirmar → Consultar historial y catálogo.**

Conserva el Excel original y verifica siempre el total antes de confirmar. Al usar una instalación de pruebas conectada a la base real, los precios también se actualizan en esa base.
