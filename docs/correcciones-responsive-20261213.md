# Correcciones responsive — primera tanda, 13/12/2026

Base publicada: `1a42415c59b5aa2b86d6019c1b8f4a72b5b06c2c`. Auditoría de origen: [49121822235](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49121822235), [informe](https://github.com/ArchaiosMagister/ScholaClassica/blob/audit/liquid-glass-deploy-20261213/docs/auditoria-defectos-visuales-20261213.md).

- VIS-01/02: reducir el mínimo intrínseco de las etiquetas y selectores de Morfología; una columna flexible real en móvil. Preservar todas las opciones nativas, incluido el menú de actividades de Griego.
- VIS-03/04/05: Appendix, corrección integrada exclusivamente CSS. Cabecera flexible, selector de tema en flujo normal en móvil, marca capaz de envolver; rejillas anidadas con mínimo cero, secciones por lengua apiladas en tablet. No tocar `vendor/appendix`, corpus, temario, algoritmos, paleta ni motor óptico.
- VIS-06: aviso de traducción flotante pendiente de hit-testing, no se mueve sin comprobarlo.
- VIS-07: localizar el elemento causante del desbordamiento en Modificación preverbial. Candidatos de solapamiento y áreas táctiles restantes pendientes de conciliación.

La prueba nueva mide los nueve recorridos (cuatro cursos de Morfología, portadas ES/VAL y tres páginas de curso Appendix), cinco viewports, tres temas y dos estilos, en Chromium y WebKit. 270 estados previstos por motor, 540 en total; inspección del ancho de documento y geometría de cada celda/cabecera/tarjeta. Movimiento reducido para medición estable; las pruebas ópticas y funcionales originales siguen intactas. Sin ocultar el overflow del documento. Capturas de fallos y medidas se guardan en Actions.

**No fusionar ni publicar si falla la matriz responsive o la CI íntegra.** Las pruebas nuevas aún no han sido ejecutadas al redactar esta entrada. No afirmar verificación física de iPad/iPhone. Las demás aplicaciones no cambian.

## Segunda tanda — estado al 13/12/2026
- Primera tanda #226: 540/540 comprobaciones geométricas, CI general 75 etapas; fusionada en 46352ae6c2965bd99d39ff9c6b844fded14afc7d y desplegada con éxito en 49124739035.
- #227: tras corregir una errata de prueba y conservar el marcador de caché histórico de Evolutio (el hash de recursos cambia automáticamente), 49127022118 confirmó 540 estados y 124 comprobaciones focalizadas; no se reprodujo el solapamiento de Etymologicon.
- VIS-07: diagnóstico de WebKit confirmó desbordamiento del selector nativo #round (76 px en Clásico, 71 en Cristal con 320 px). La disposición en filas corrige el ejercicio inicial, pero el título más largo aún produjo 35 px de overflow en 49127365028. Se añade contención de pintura exclusivamente a la fila del selector, tamaño intrínseco contenido, elipsis de la opción cerrada y foco hacia dentro. No se oculta el overflow de página ni se acorta el catálogo. Nueva regresión con los títulos largos de Latín I y II y comprobación de opciones originales, selección y foco. Pendiente de confirmar en ambos motores.
- CI general 49127364991: el navegador se cerró durante la prueba óptica (Target page, context or browser has been closed); sin conclusión sobre su causa. No se modifica esa prueba. Volver a ejecutar la CI completa.
- Palabra del día #38, fuera de este repositorio: CI 49127437684 satisfactoria, fusionada en fd3b761e584858d0c881af5b589a75f028732e46. Confirmación del despliegue pendiente.
