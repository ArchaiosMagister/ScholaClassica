# Auditoría de defectos visuales — 13/12/2026

Alcance: seis aplicaciones públicas; 20 páginas/variantes anónimas previstas, incluyendo módulos de ScholaClassica. No se toca código de producción. Ejecución: https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49121822235. Chromium y WebKit, 320×844, 390×844, 820×1180, 1180×820, 1280×900. Temas por controles nativos cuando se detectan; en otros casos esquema del sistema. Cristal cuando se dispone de selector visible, movimiento reducido para estabilizar mediciones. Sesiones nuevas; únicamente GET/HEAD públicos del mismo origen, sin autenticación, datos personales ni escrituras; service workers bloqueados para aislar el ensayo de geometría. No es una prueba de actualización PWA ni certificación de GPU. Los PNG se conservan como artefactos de CI durante siete días; este informe se basa en los registros de geometría, no en una inspección manual de todos los PNG.

## Incidencias medidas (ambos motores salvo indicación)

| ID | Página | Reproducción | Defecto | Prioridad |
|---|---|---|---|---|
| VIS-01 | Morfología, subject=gr1 | 320×844, claro, Cristal | scrollWidth 473 frente a 320; cinco selectores #subject, #unit, #activity, #kind, #review-mode de 437 px, x=36. | Alta |
| VIS-02 | Morfología | 820×1180 | #activity de 437 px se superpone a #kind unos 68×43 px. | Alta |
| VIS-03 | Appendix (portada, Latín I, Griego I y portada valenciana) | 320×844 | a.brand excede anchura; overflow de 25 px Chromium y 71 px WebKit; su rectángulo coincide con #theme-mode. | Alta |
| VIS-04 | Appendix, portadas ES/VAL | 820×1180 | bloque de tarjetas griegas desborda 160 px ES y 143 px VAL; tarjeta de sintaxis parcialmente fuera del viewport. | Alta |
| VIS-05 | Appendix, cabecera | 1180×820, WebKit | selector de tema rebasa el viewport 4 px ES y 11 px VAL. | Media |
| VIS-06 | Appendix valenciano | 390×844 | los rectángulos de #home-year y a.val-error-report se solapan unos 131×29–30 px; confirmar hit-testing y corregir si la acción flotante intercepta el selector. | Media; solapamiento geométrico confirmado, efecto táctil por comprobar |

| VIS-07 | Modificación preverbial | 320×844, WebKit | scrollWidth 391 frente a 320; 71 px de desbordamiento de página. El primer detector no identifica el elemento causante. | Media; localizar causa antes de modificar |

Evidencia: VIS-07 job 151104638626; Morfología jobs 151104638551 y 151104638767; Appendix 151104638634 y 151104638505. Propuesta: ajustar mínimos de grid/flex, max-width y breakpoints; cabecera con filas separadas cuando el ancho lo exige; conservar textos, navegación, semántica y lógica académica. Probar sin ocultar globalmente overflow-x: no debe enmascararse contenido.

## Controles pequeños medidos (mejoras, no infracción de accesibilidad demostrada)

- Vocabula: #all, #none y #retry-cloud de 20 px de altura, resúmenes «Cómo practicar» y «Consultar vocabulario seleccionado» de unos 20 px.
- Palabra del día en ambos cursos: resumen «¿No cambia el icono en iPhone o iPad?» de 14 px de altura. Aumentar área activa sin agrandar necesariamente texto.
- Evolutio: resumen «Consultar las 20 normas oficiales» de unos 20 px en ambos motores. Etimología práctica: «¿Cómo se instala?» de 21–21,6 px en ambos motores.
- Syntaxis: botones de palabras breves et, ὁ, οἱ de 13–23,9 px de ancho y 44 px de alto. No aplicar indiscriminadamente 44 px de ancho: alteraría el flujo del texto. Estudiar separación y hit-testing.
- Entradas nativas de archivo de Vocabula y Repaso: revisar presentación sin sustituir el control innecesariamente.

## Candidatos no confirmados como defectos

El detector de solapamiento inicial usa rectángulos, no todos los recortes verticales ni visibilidad efectiva de contenidos de details cerrados. No confundirlos con controles visibles inaccesibles. El buscador del portal tiene lista desplazable con overflow:auto; la superposición con «Mostrar más» puede ser un recorte normal. Los avisos flotantes se superponen deliberadamente al contenido; revisar solo si persisten o bloquean una acción. Palabra del día (historial/summary), Repaso (enlaces léxicos), Valentia (restore-progress/summary) y Etimología práctica (selector de tema/étimo) requieren una comprobación focalizada de pintura, recorte, hit-testing y estado de los desplegables. Los enlaces de salto fuera de pantalla son intencionados hasta recibir foco y no se contabilizan como defectos.

## Cobertura comprobada al redactar

18/18 jobs completados correctamente, 576 estados medidos (288 Chromium, 288 WebKit). AppNotas y Libellus: sin candidatos en las pantallas iniciales anónimas ensayadas (10 estados por motor y aplicación); no se ha abierto un cuaderno ni un documento de prueba. Valentia: 11 estados por motor, un candidato WebKit no confirmado. Palabra del día: 30 por motor; dos errores JS por motor registrados sin atribución causal, con conexiones externas bloqueadas y sin autenticación. Syntaxis: 24 estados por motor. Portal: 20 por motor. Appendix: 60 por motor. Study: 62 por motor. Study2: 61 estados por motor. La conclusión no cubre todos los datos, formularios, menús ni diálogos internos; pendiente una fase específica con fixtures ficticios y controles reales, movimiento normal y revisión de capturas. No se ha modificado ni publicado ninguna aplicación en esta auditoría.

## Criterio de aceptación de las futuras correcciones

Cero desbordamiento de página involuntario, ningún control fuera de su celda ni superposición entre controles activos; preservar desplazamiento interno deliberado, enlaces de salto, selectores nativos, datos, contenidos y accesibilidad. Regresión específica para cada ID en ambas familias de navegador, los cinco viewports y los temas disponibles, además de la CI íntegra del repositorio. No extender el catálogo de efectos.

## Seguimiento: cuaderno ficticio de AppNotas y cierre de regresiones

La ejecución [49130842999](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49130842999) sobre AppNotas `9b3be2b6bb0b410b36c6f48ef4f466037775284b` completó 599 estados Chromium y 601 WebKit, sin errores de ejecución. Compilación local sin configuración Dropbox de producción; contexto desechable y cuaderno de demostración nativo. Cinco resoluciones, tres temas y Clásico/Cristal. Se recorrieron notas, cálculos, competencias, alumno, aula, agenda, evaluaciones, extraescolares, currículo, rúbricas, ajustes y diálogos detectados. No se usaron cuadernos reales. Las mediciones no detectaron desbordamiento de documento ni texto/control fuera de su caja. No constituye una inspección humana de todas las capturas.

Se midieron nueve candidatos pequeños por motor, agrupados en cinco tipos: aviso de convocatorias 18–19 px; restablecer color 21 px; descripción curricular 14 px; cinco resúmenes de vínculo de competencia 14 px; competencias personalizadas 16 px. [AppNotas #115](https://github.com/ArchaiosMagister/AppNotas/pull/115) incorpora ajuste CSS táctil localizado y renovación de caché v262; pendiente de CI. Los restantes 64/63 candidatos de oclusión corresponden a capas de menús, barra de navegación fija o desplegables abiertos: no se contabilizan automáticamente como defectos. Se conserva el comportamiento existente; para confirmar incidencias adicionales, aislar controles de la capa activa y comprobar acceso tras cerrar la capa/desplazar.

ScholaClassica #226 publicada en `46352ae6c2965bd99d39ff9c6b844fded14afc7d`. #227 fusionada en `8286260e7ec802c611c0202b05823ab9b327cc84` tras 540/540 estados, 196/196 comprobaciones focalizadas, 80/80 mediciones VIS-07 sin desbordamiento (49129828447) y CI general 75 etapas correctas (49129828437). Despliegue de main 49131727510 en curso al redactar. Palabra del día #38 publicada en `fd3b761e584858d0c881af5b589a75f028732e46` con ambos shells v43 y CI completa tras repetición de WebKit; cotejo público exacto de archivos 49130910934. Syntaxis: conservar la geometría tipográfica de las palabras mientras no haya defecto de selección reproducible.

No fusionar esta rama de auditoría. Sin nuevas funcionalidades. Quedan comprobaciones específicas de acceso a controles de capas activas, estados de documentos y formularios no cubiertos y aceptación física.

## Seguimiento de editores y diálogos

- ScholaClassica: ejecución de publicación 49131727510 correcta, regresión responsive 49131727469 correcta. 
- AppNotas: #115, 900 comprobaciones táctiles correctas; las cuatro validaciones de la revisión `c48495c76388e1a8cd658a896799dda9054bad97` superadas (49133775888, 49133776004, 49133776028 y 49133776066). Fusionada en `63cb680da780baf7a604ebcaab38f1ed595cbd38`; verificar Cloudflare mediante cotejo de CSS y SW v262. Se actualizó el manifiesto SHA256 y la referencia de caché del diagnóstico offline, sin modificar datos.
- Libellus Studio: [49134142407](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49134142407), 280 estados por motor, 560 total; PDF ficticio de tres páginas, DOCX ficticio A4, nombre largo sin espacios, vistas focalizada y completa, paneles de ayuda abiertos, cinco tamaños, ambos temas de la aplicación y Clásico/Cristal. Sin desbordamiento de documento/etiquetas ni controles pequeños según los umbrales de detección. Cuatro candidatos por motor de oclusión de resúmenes sin texto visible, con herramientas de anotación, marcador y metadatos. No confirmar defecto sin verificar el resumen realmente pintado y la posibilidad de abrirlo en la capa activa. No modificar Libellus por ahora.
- Valentia: [49134387091](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49134387091), 725 estados por motor, 1450 total, sin errores de ejecución. Fichas y ampliación del texto, registro y resultados ficticios, foto, guía, demostración docente, QR de acceso y bóveda descartable. WebKit a 320 px: la última línea de tres botones largos rebasa su caja (Generar QR de inscripción, Presentar clasificación final, Cerrar clasificación definitiva). [PR #30](https://github.com/ArchaiosMagister/ValentiaEpigraphica/pull/30): CSS móvil localizado y regresiones de rectángulos de texto a 320/375/390/412 px, SW RC51. No fusionar hasta CI correcta. Otros candidatos de oclusión corresponden a navegación fija inferior o atajos docentes sticky; no implican por sí mismos un control inaccesible.
- Ninguna cuenta o cuaderno real, ninguna conexión externa en los recorridos. Capturas de candidatos como artefactos; mediciones automatizadas, no inspección visual humana exhaustiva. Pendiente confirmar acceso tras desplazar los controles y realizar aceptación en dispositivos físicos.

## Publicación de las correcciones finales — 13/12/2026

- AppNotas: validaciones en main 49135600239 y 49135600212 completadas correctamente. Caché v262 confirmada públicamente.
- Valentia #30: CI 49135745754 correcta en Chromium (19 pasos) y WebKit (18 pasos, regresiones funcionales generales ejecutadas en Chromium). Las nuevas regresiones de rectángulos de texto y los recorridos docentes, diseño, caché y óptica se ejecutaron en ambos motores. Fusionada en `d3453d834fc618339d66695a771d66271df1f789`.
- Cotejo público [49136524634](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49136524634): 32 archivos verificados exactamente, incluidos CSS corregidos y trabajadores estáticos de AppNotas v262 y Valentia RC51. Cero discrepancias; las seis aplicaciones están publicadas con las revisiones esperadas de recursos examinados.
- Libellus: contraste focalizado de los cuatro candidatos de oclusión [49136488740](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49136488740) en curso al redactar. Identifica los resúmenes por su padre real, texto, estilos y geometría, y prueba acceso y conmutación de los desplegables visibles. No hay modificación de producción de Libellus. No tratar los candidatos como defectos confirmados hasta examinar las mediciones.
- Se mantienen fuera de alcance Scrinium, GeneradorExamenes y Gymnasium. No se incorporan funciones ni efectos adicionales. La aceptación en dispositivos físicos no está cubierta por los navegadores emulados.

## Cierre de la auditoría automatizada

**Resultado:** todas las correcciones de producción ratificadas en esta fase están publicadas. No se justifica un nuevo cambio de producción en Libellus Studio.

El contraste [49136488740](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49136488740) concluyó correctamente en Chromium (151151338130) y WebKit (151151338380). Los cuatro escenarios por motor corresponden a un único elemento, `#selectionAdvanced > summary`, dentro de `#pageSelectionPanel` cerrado. Aunque su caja se sigue calculando, el elemento no está pintado (`checkVisibility=false`), su `innerText` está vacío y no intercepta pulsaciones. Se verificaron 18 controles visibles por motor (36 en total): todos alcanzables por su centro, con apertura y cierre nativos correctos. No quedan defectos de Libellus confirmados por esta auditoría. Conservar su publicación existente.

### Estado de las aplicaciones

| Aplicación | Revisión publicada | Resultado |
| --- | --- | --- |
| ScholaClassica | 8286260e7ec802c611c0202b05823ab9b327cc84 | #226 y #227; VIS-01 a VIS-07 corregidos; regresiones y despliegue correctos. |
| AppNotas | 63cb680da780baf7a604ebcaab38f1ed595cbd38 | #115; cinco ajustes táctiles, caché v262; CI y cotejo público correctos. |
| Palabra del día | fd3b761e584858d0c881af5b589a75f028732e46 | #38; ambos shells v43; CI y cotejo público correctos. |
| Valentia Epigraphica | d3453d834fc618339d66695a771d66271df1f789 | #30; tres etiquetas largas corregidas; RC51 pública y cotejada. |
| Libellus Studio | b4d870817129426b19046119df613635e2e6c6bb | Mantener versión; editores y contraste focalizado satisfactorios. |
| Syntaxis | 4cc506208589352fdf2f655d62744d04270e0b0e | Mantener versión; ningún defecto táctil reproducido que justifique cambiar la geometría del texto. |

Evidencia de publicación: 49136524634, 32 recursos públicos cotejados, cero discrepancias. Esta comprobación de archivos no equivale a certificar todos los recorridos o dispositivos. Los solapamientos propios de menús abiertos, barras fijas y elementos no pintados se distinguen de los defectos reproducibles. No se han certificado individualmente todos los candidatos de las auditorías exploratorias ni todas las combinaciones de contenido y estado.

Criterio para el cierre: no introducir más funciones, efectos ópticos o cambios especulativos. Reabrir únicamente ante un defecto concreto y reproducible. Queda fuera del alcance de esta ejecución la aceptación física en iPad/iPhone/Android/Mac, incluida la actualización de instalaciones PWA existentes con datos reales y los efectos ópticos en hardware real; debe realizarla el usuario con sus dispositivos. No se accedió a sus cuentas o datos docentes.

Scrinium, GeneradorExamenes y Gymnasium permanecen excluidos. Esta rama es un registro de auditoría, no una revisión que deba fusionarse en producción.
