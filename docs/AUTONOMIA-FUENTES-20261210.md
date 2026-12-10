# Autonomía de las fuentes docentes

Los repositorios históricos de Appendix, Vocabula y Evolutio se consideran retirados. Las copias en vendor y sus hashes conservan su procedencia y sus pruebas. No se restauran los originales ni se descargan sus archivos durante la compilación.

## Límites curriculares

- Latín 4.º: UD1–8 públicas. UD9–10 de los nuevos documentos son exclusivamente reserva docente.
- Latín I: UD1–10 públicas. Bloque UD11–12 exclusivamente reserva docente.
- Griego I: no ampliar automáticamente las unidades ni dividir los bloques agrupados de los documentos; mantener la programación aprobada.

Los documentos originales y las entradas de reserva no se incorporan a este repositorio público ni a Pages, ni siquiera en datos ocultos. La nueva fuente documental deberá cotejarse sin sobrescribir correcciones académicas ni confundir repertorio general con vocabulario exigible. Las entradas repetidas en unidades autorizadas pueden conservarse por esa procedencia anterior.

Los enlaces a otras aplicaciones activas son navegación opcional, no dependencia de compilación. Supabase se mantiene; sus respaldos y los de progreso de las instalaciones antiguas deben comprobarse por separado. Philologus queda fuera de esta fase.

La proyección del alumnado conserva 1924 de las 2055 fichas históricas: se omiten 49 de Latín 4.º y 82 de Latín I que solo pertenecen a la reserva. Se retiran etiquetas de reserva de las fichas también documentadas en unidades ordinarias. El banco histórico corregido se reconstruye únicamente en build/academic-audits, no en dist. El catálogo estático docente y el banco de repaso también reciben la proyección; los IDs de fichas de reserva se admiten para importar progreso antiguo sin reactivar su contenido. No se eliminan del snapshot histórico ya existente. Los documentos nuevos no se publican.

La auditoría de identidades PWA usa seis manifiestos externos históricos copiados en config/pwa-fleet-snapshot con sus commits y blobs exactos, más los dos manifiestos de ScholaClassica de la revisión actual. Ninguna CI depende de los otros repositorios. El diagnóstico de sitios publicados se conserva únicamente como comando manual y opcional; no acredita el estado de sitios ausentes ni afecta al build.
