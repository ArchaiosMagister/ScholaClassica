# Correcciones responsive — primera tanda, 13/12/2026

Base publicada: `1a42415c59b5aa2b86d6019c1b8f4a72b5b06c2c`. Auditoría de origen: [49121822235](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49121822235), [informe](https://github.com/ArchaiosMagister/ScholaClassica/blob/audit/liquid-glass-deploy-20261213/docs/auditoria-defectos-visuales-20261213.md).

- VIS-01/02: reducir el mínimo intrínseco de las etiquetas y selectores de Morfología; una columna flexible real en móvil. Preservar todas las opciones nativas, incluido el menú de actividades de Griego.
- VIS-03/04/05: Appendix, corrección integrada exclusivamente CSS. Cabecera flexible, selector de tema en flujo normal en móvil, marca capaz de envolver; rejillas anidadas con mínimo cero, secciones por lengua apiladas en tablet. No tocar `vendor/appendix`, corpus, temario, algoritmos, paleta ni motor óptico.
- VIS-06: aviso de traducción flotante pendiente de hit-testing, no se mueve sin comprobarlo.
- VIS-07: localizar el elemento causante del desbordamiento en Modificación preverbial. Candidatos de solapamiento y áreas táctiles restantes pendientes de conciliación.

La prueba nueva mide los nueve recorridos (cuatro cursos de Morfología, portadas ES/VAL y tres páginas de curso Appendix), cinco viewports, tres temas y dos estilos, en Chromium y WebKit. 270 estados previstos por motor, 540 en total; inspección del ancho de documento y geometría de cada celda/cabecera/tarjeta. Movimiento reducido para medición estable; las pruebas ópticas y funcionales originales siguen intactas. Sin ocultar el overflow del documento. Capturas de fallos y medidas se guardan en Actions.

**No fusionar ni publicar si falla la matriz responsive o la CI íntegra.** Las pruebas nuevas aún no han sido ejecutadas al redactar esta entrada. No afirmar verificación física de iPad/iPhone. Las demás aplicaciones no cambian.
