# Liquid Glass: inventario y cierre de publicaciones — 13/12/2026

Acta de auditoría de solo lectura. No fusionar la rama de auditoría. No introduce efectos, cambios de interfaz ni versiones de aplicaciones.

## Versiones públicas verificadas

Cierre definitivo del alcance de seis aplicaciones públicas. Cotejo HTTP final de 30 archivos seleccionados en siete ámbitos, todos exactos, el 13/12/2026 a las 14:27:22 UTC: https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49121180656. No es un hash completo de todos los archivos de cada aplicación.

| Aplicación | Commit publicado | Identificador de actualización comprobado | Evidencia automatizada |
|---|---|---|---|
| ScholaClassica | 1a42415c59b5aa2b86d6019c1b8f4a72b5b06c2c | schola-portal-e3adb468efb0db3f1bee | https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49120314831 |
| AppNotas | 9b3be2b6bb0b410b36c6f48ef4f466037775284b | cuaderno-docente-static-v261-dev | https://github.com/ArchaiosMagister/AppNotas/actions/runs/49107956167 |
| Libellus Studio | b4d870817129426b19046119df613635e2e6c6bb | release cc6fdfd0151914db7852 | https://github.com/ArchaiosMagister/LibellusStudio/actions/runs/49100254269 |
| Valentia Epigraphica | 54f3f7de3bb8af34f12cb98c3f97302a429db8d2 | 1.0-rc50-cristal-catalogue-touch | https://github.com/ArchaiosMagister/ValentiaEpigraphica/actions/runs/49111653839 |
| Palabra del día, Bachillerato / 4 ESO | bcd301db59c09cd8b75d77d0d0e82f6a261dc188 | palabra-shell-bach-v42 / palabra-shell-4eso-v42; glass-713fd8123cb6f826 | https://github.com/ArchaiosMagister/Palabra-del-dia/actions/runs/49100735084 |
| Syntaxis | 4cc506208589352fdf2f655d62744d04270e0b0e | 20261209-analysis-mobile-4-cristal-a16e239458f2; glass-e548cbc948f5f1e7 | https://github.com/ArchaiosMagister/Syntaxis/actions/runs/49100754391 |

## Evidencia contrastada en los registros de Actions
- ScholaClassica: navegación, offline, aislamiento de ámbitos, estado de regreso al portal y módulos; auditoría de portada 30 combinaciones en ejecución 49114078699. RC2 del paquete separado validada (PR #225, CI 49118642967, 75 etapas correctas), fusionada y desplegada en GitHub Pages; 73 etapas correctas de validación en main y cinco etapas correctas de despliegue en 49120314831. Cotejo final de worker, surface.js, resource-touch.js, adapter.js y CSS publicado: cinco coincidencias exactas. El paquete RC2 no se redistribuye automáticamente a las copias de otras aplicaciones.
- AppNotas: job 151060843303, prueba de cambio de caché para instalaciones previas, conservación de notas en cambios de navegación, migración de versiones de datos, sincronización divergente, rechazo de copias inválidas y migración de origen.
- Libellus Studio: job 151037870544, conversión DOCX en Chromium y WebKit, reutilización offline de caché beta verificada, texto, formatos A4/A5 e imposición. No equivale a demostrar toda actualización entre versiones históricas de la PWA.
- Valentia: jobs 151072585223 y 151072585466, recursos ópticos locales, precaché y navegación offline con registro intacto. Regresiones funcionales en Chromium.
- Palabra del día: job 151038018991, 114 comprobaciones aprobadas, separación de cachés por curso y rutas, conservación de almacenamiento y detección de datos dañados. Regresión docente/alumno en Chromium y WebKit (jobs 151038019147 y 151038019250). No afirmar una migración real entre todas las versiones.
- Syntaxis: jobs 151038079155 y 151038078838, actualización PWA atómica en Chromium y WebKit, rechazo de versiones incompatibles, recarga explícita, progreso conservado, nuevo shell offline y cachés hermanas intactas.

## Lista de aceptación en dispositivos físicos (pendiente)
Usar una instalación existente, sin borrar datos, desinstalar ni limpiar las cachés del navegador. Antes de actualizar, exportar copia de seguridad si la aplicación lo permite. No usar datos de alumnado en capturas o informes.

1. Abrir la PWA existente con conexión; anotar versión visible, tema y estado local de una muestra no sensible. Si no queda una versión anterior instalada, marcar la prueba de migración real como no reproducible en ese dispositivo.
2. Actualizar con el mecanismo ya previsto por cada aplicación y cerrar/reabrir si lo solicita. No forzar una recarga mientras haya edición, guardado o sesión activa.
3. Verificar los datos existentes y preferencias. Schola: itinerario/progreso y cada módulo; AppNotas: integridad del cuaderno y sincronización; Libellus: una conversión de prueba local; Valentia: navegación y registro; Palabra del día: ambos cursos y favoritos; Syntaxis: ejercicio guardado y reanudación. No modificar registros docentes reales para ensayar.
4. Recorrer claro, oscuro y OLED cuando esté disponible, modo clásico y Cristal, iPad vertical y horizontal, iPhone, teclado visible, zoom y menús. Confirmar que no hay doble toque, desbordamiento, control inaccesible ni lente sobre un campo de escritura.
5. Con el shell ya instalado, activar modo avión y comprobar las operaciones que cada aplicación anuncia como offline. Reconectar y verificar recuperación sin duplicación ni pérdida. No exigir offline a servicios diseñados para necesitar conexión.
6. Comprobar desplazamiento y animaciones con movimiento reducido y, si están disponibles, reducción de transparencia/contraste. Evaluar fluidez, calentamiento y autonomía en uso normal frente a Clásico; no asignar porcentajes de consumo sin medición.
7. Si se detecta un defecto, registrar aplicación, versión, dispositivo, sistema, orientación, tema, gesto y resultado esperado/obtenido. Corregir únicamente el defecto reproducible. No introducir más efectos.

Los dispositivos físicos no están disponibles en el entorno de auditoría. Los ensayos automáticos y el cotejo HTTP no sustituyen esta aceptación. No se incluyen direcciones de aplicaciones privadas, identificadores personales ni secretos en esta acta pública de auditoría.

## Resolución de cierre

Las seis aplicaciones del alcance quedan cerradas en la fase de desarrollo visual. No quedan PR experimentales de Cristal abiertas en ScholaClassica tras la sustitución de RC1 por RC2; se conserva el historial. No se requieren nuevos efectos, funcionalidades ni cambios preventivos. Cualquier intervención posterior debe responder a un defecto reproducible. La aceptación en dispositivos físicos sigue sin ejecutarse y no se presenta como superada. El resto de aplicaciones queda fuera del alcance de esta acta. Auditoría final: 30/30 recursos exactos, cero discrepancias; job 151102617108.
