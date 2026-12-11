# ScholaGlass · módulos de estudio (candidata)
 
Ocho módulos públicos: Appendix (castellano/valenciano), Vocabula, Evolutio, Sintaxis y conceptos, Morfología, Etymologicon, Modificación preverbial y Latinismos. El selector Estilo comparte la preferencia ya existente de portada (Clásico por defecto; Cristal; Automático) sin migración ni escrituras académicas. Área docente, Scrinium y GeneradorExamenes quedan excluidos.
 
Se conserva el motor original MIT fijado, compilado y verificado por buildPortalGlass. Las superficies locales reutilizan el renderer ScholaGlass DOM; botones con refracción y elasticidad original, lente de selección en grupos con una selección nativa y paneles ópticos en tarjetas adecuadas. La entrada de tarjetas usa una muestra de stepSpring y SPRINGS.press del motor original, aplicada por Web Animations. El resto recibe un acabado CSS reversible y discreto, sin transformar campos de respuesta, teclado griego, opciones de test, tablas ni tarjetas con campos editables. No se animan datos al escribir; las tarjetas entran una vez por identidad visible, con un límite de tres por lote. Máximo seis superficies por documento, dos tarjetas ópticas, límites de tamaño y captura local acotada. Los grupos con multiselección no usan lente móvil. El modo OLED conserva los colores existentes.
 
No se añaden CDN ni dependencias. Los ocho módulos reciben sus propias copias dentro de sus ámbitos de caché y sus versiones se derivan de contenido. Los originales vendorizados, los motores académicos y los datos permanecen byte a byte. El selector compartido se sincroniza también al volver desde BFCache. La óptica se suspende con movimiento reducido, pestaña oculta o diálogos; con contraste reforzado, colores forzados o transparencia reducida se restaura Clásico. Fallback CSS si falla WebGL. GlassSweep y fusión por arrastre quedan fuera de esta tanda, porque pueden interferir con ejercicios o cambios de respuesta.
 
Pruebas: integridad y precaché de cada copia, control nativo, ocho módulos Chromium/WebKit, límite de superficies, tamaños táctiles, reducción de movimiento, vuelta a la portada y arranque óptico offline. Publicación solo tras CI íntegra y revisión visual en iPad.

## Segunda tanda: transiciones semánticas y acordeones
 
Se amplía el contrato de archivos exactos de Appendix, Evolutio y Vocabula únicamente con los ocho recursos declarados en MODULE_GLASS_FILES. La primera CI compiló y pasó 713/716 pruebas; las tres discrepancias eran inventarios de publicación anteriores a la óptica, no cambios de corpus. Se conservan las comprobaciones byte a byte de los originales y se añade el inventario cerrado de Vocabula.
 
Las tarjetas de Vocabula y Etymologicon tienen un giro óptico breve de 14 grados al revelar y de 8 grados al cambiar de pregunta, con las muestras del muelle original. No se crea una cara duplicada, no se ocultan respuestas ni se demora el foco. Se animan además enunciados/resultados estáticos de Evolutio, Morfología, Sintaxis y conceptos, Latinismos y Modificación preverbial. Las tarjetas con controles (por ejemplo Latinismos) animan solo el título si es seguro. Las animaciones se cancelan al interactuar, cambiar a Clásico, ocultar la pestaña o reducir movimiento. Máximo seis animaciones simultáneas; los cambios de texto sin cambio de identidad no reinician el efecto.
 
Los acordeones de Appendix, Etymologicon, Evolutio y Modificación preverbial conservan la activación HTML nativa, incluso por teclado y apertura masiva. En una activación individual, se usa el resorte de GlassAccordion (masa 1, rigidez 300, amortiguación 20): interpolación progresiva de tamaño en navegadores compatibles y entrada recortada con el muelle original en los restantes. El cierre sin interpolación nativa es inmediato; las secciones grandes o con campos/tablas no se animan íntegramente. No se intercepta ningún click ni se cambia el orden de los controles. 
 
Afinado antes de publicar: la entrada de las tarjetas precede a la asignación de lentes, las animaciones anidadas se excluyen y los acordeones con enlaces usan fundido sin recorte. Para secciones demasiado extensas, se anima solo la cabecera; sus controles y sus tablas permanecen inmóviles.

Aislamiento adicional: las superficies WebGL no se insertan directamente en details/summary ni en tablas. Una valoración de una tarjeta ya revelada no reinicia su transición; solo un ciclo nuevo de ocultación/revelado lo permite. Prueba de regresión añadida.

## Tercera tanda: acabado y lente de respaldo

Rama superpuesta a la candidata 5a9cebc, para no cancelar su CI. El acabado de cristal aplica una capa de brillo muy ligera solo a controles y tarjetas sin imagen de fondo propia. Un reflejo radial sigue el ratón/lápiz y responde al toque, sin interceptar eventos y sin capturar el desplazamiento táctil. Un único reflejo activo; las superficies que ya usan WebGL conservan exclusivamente sus reflejos originales. No se crea ninguna zona de interacción nueva ni se añade un bucle continuo de animación.

Los grupos de selección nativos reciben un contorno CSS móvil si el motor no ofrece lente WebGL lista. El contorno sigue el muelle SPRINGS.slide original; conserva el fondo y el texto del botón seleccionado, de modo que no se altera su contraste, identidad ni estado. Se actualiza al seleccionar, redimensionar y retirar un grupo; máximo cuatro contornos visibles. Movimiento reducido conserva la selección sin transición. El modo clásico retira todas las marcas y restaura las variables inline. Los fondos que ya contienen una imagen o gradiente no se sustituyen. Se añaden pruebas Chromium/WebKit con WebGL deshabilitado deliberadamente, selección rápida, coordenadas, puntero, reducción de movimiento y reversibilidad. No se modifican las fuentes originales, los recursos de caché ni el modelo académico.

Optimización del acabado: como máximo 24 superficies visibles, priorizando botones, además de los cuatro contornos y el único reflejo activo. Se retiran los efectos al salir de la vista, se reevalúan los fondos nativos en cambios de tema o estado y se comprueba la geometría al pasar del iPad al móvil. No se decoran las cientos de fichas cerradas del glosario.


## Cuarta tanda: controles nativos, configuración y ventanas

La ampliación validada #205 se consolidó en #204, con el árbol Git idéntico a 9f6077e. Esta rama añade los acabados exteriores de las áreas de configuración de los ocho módulos y una selección explícita de campos de configuración y búsqueda. No se aplica a campos de respuesta, tablas, teclado griego, opciones de test ni contenido editable. Hasta 48 decoraciones estáticas; las superficies WebGL conservan el máximo de seis y priorizan las acciones principales. Los colores, valores, estados disabled, dimensiones de edición, semántica y foco siguen siendo nativos.

- GlassInput / Search / Select: el borde y el halo crecen ópticamente al enfocar, con una curva muestreada del resorte de pulsación, sin alterar el ancho ni sustituir el desplegable del sistema.
- GlassCheckbox / Radio: únicamente las casillas de configuración explícitas (unidades, modos y errores pendientes) reciben un muelle breve en el glifo nativo después del cambio de estado. No se sustituyen por interruptores ni se añade ninguna acción.
- GlassPanel / Badge: material de cristal con relieve más visible en paneles de filtros y ajustes; acabado de estado y entrada de avisos de almacenamiento/actualización cuando cambian, no de respuestas o calificaciones.
- GlassDialog / Popover: apertura visual del diálogo de informe real de Vocabula/repaso, conservando el foco, Escape y cierre propios. Los lienzos se desmontan al abrirlo. Acordeones adicionales de progreso/metodología de Etymologicon.
- Más botones de navegación, unidades, informe, tarjetas y subtipos de Evolutio. Sin acciones duplicadas.

Se añaden pruebas en los navegadores sobre el buscador, selectores, casilla nativa, apertura/cierre del informe, ausencia de estilos en los campos de respuesta y limpieza al volver a Clásico. Los recursos y ámbitos offline son los mismos. El barrido de pantalla y el arrastre entre tarjetas se mantienen excluidos: pueden interferir con el estudio y no tienen una función académica equivalente. No se han editado los módulos vendorizados, sus datos ni los motores.

La auditoría inicial de 8843daf detectó un primer fotograma sin sombra al activar y enfocar el selector de actividad de Vocabula. El material interior/exterior se aplica ahora de inmediato (prioridad acotada al campo marcado), y el muelle anima el desplazamiento del halo/contorno, no la interpolación de `none` a una sombra interior y exterior. Se comprueba el foco real, la sombra desde el primer fotograma y el desplazamiento final del contorno. No se suprime el anillo de foco del navegador. Se añade una auditoría óptica rápida paralela a la validación completa.

La auditoría rápida utiliza el mismo build de producción y registra exclusivamente el workspace concreto de checkout como directorio Git seguro dentro del contenedor Playwright; no desactiva la protección global. Cuando se habilita SCHOLA_GLASS_SCREENSHOTS, conserva capturas de los ocho módulos en iPhone/iPad y Chromium/WebKit. La CI íntegra sigue siendo obligatoria.

## Revisión de contraste en los ocho módulos

Las 32 capturas de la candidata 588edc4 (ocho módulos, dos tamaños, Chromium y WebKit) mostraron un defecto real: algunas píldoras de navegación con tinta blanca podían quedar ilegibles al sustituir el fondo original por la lente clara. Se elimina esa sustitución: fondo, borde y tinta nativos permanecen, incluso durante el desplazamiento de la selección. La opacidad de la textura óptica queda limitada por el contraste WCAG de la tinta sobre el fondo sólido calculado y las mezclas extremas de blanco/negro, objetivo mínimo 4,5:1. Si no se conoce el fondo (gradiente propio, etc.) o no hay margen de contraste suficiente, se conserva el acabado CSS, sin registrar una lente ilegible. El contorno de selección continúa visible sobre el fondo nativo. Se añaden pruebas numéricas y de conservación del color real de los botones.

WebKit seguía informando `box-shadow:none` en el select nativo de Vocabula aun con prioridad explícita. Se aplica una cara de select CSS (flecha con dos gradientes, sin iconos externos), conservando el select HTML y su menú nativo. No se toca la apariencia de listboxes, campos de respuesta ni teclado griego. El buscador marcado conserva su input real. Se exige sombra y foco reales en ambos motores; la aserción no se elimina.


## Quinta tanda: navegación, móviles y temas

Integradas las cuatro tandas validadas en #204, con el árbol exacto de 3244766. La revisión de 32 capturas confirmó la restauración de las tintas de las cabeceras; se detectó una etiqueta excesivamente estrecha en las tres pestañas de Repaso a 390 px. En Cristal se permiten saltos de línea, altura mínima 44 px y relleno adaptable de las pestañas de Vocabula/Repaso hasta 320 px. No se abrevia ni oculta ninguna sección.

Las lentes de contorno se aplican también a las navegaciones HTML con aria-current de Etymologicon, Vocabula y Repaso. La navegación entre páginas es nativa; en cada destino se destaca la sección activa. Solo las selecciones de botones aria-pressed admiten el desplazamiento WebGL real. La decoración de contorno usa una capa inerte de recorte propia, sin recortar controles/foco, con ajuste instantáneo al cambiar tamaño y sin desplazamiento del documento. Los resortes originales de pulsación se usan también para la escala de botones CSS y las casillas de normas de Evolutio. Al cambiar de tema se añade un barrido de luz de un solo recorrido sobre la marca fija, sin captura de página ni lectura del ejercicio. Se desmonta con Clásico, movimiento reducido, ventana oculta o diálogo.

La auditoría específica añade la selección real de Oscuro y OLED donde existen, restaurando Claro, y capturas por tema. Prueba los tres rótulos de Repaso a 320/390 px, hit testing del contorno, recorte, reversibilidad y la geometría tras el redimensionamiento. No se cambian datos académicos, lógica de ejercicios ni ámbitos PWA. La revisión física iPad sigue pendiente.

La captura Chromium de 68abf1a a 390 px confirma las tres etiquetas legibles, incluida «Sintaxis y conceptos» en dos líneas. Se iguala la altura de las tres cápsulas. La aserción geométrica mide exclusivamente los rectángulos de los nodos de texto visibles, no el lienzo absoluto que contiene el relieve exterior; se exige texto íntegro, tres rótulos, altura de al menos 44 px y alturas iguales.

La revisión de las capturas Oscuro/OLED detectó el enlace flotante de erratas valencianas de Appendix: su CSS nativo empleaba `--surface` inexistente y, por tanto, un fondo blanco con tinta clara. En Cristal se utiliza la pareja real `--paper`/`--ink` y opacidad completa, sin modificar destino, posición ni controlador. Se comprueba contraste >= 4,5 y destino nativo en ambos temas.
