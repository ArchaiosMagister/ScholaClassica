# Cierre de Cristal — 13 de diciembre de 2026

## Línea publicada de ScholaClassica
- PR #224, commit `99240870e1d91849aa6232d0eccd86761d2e7521`, caché de portada `schola-portal-b4c94fd161928d0654aa`.
- [CI y despliegue en GitHub Pages](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49114346895): correctos.
- [Auditoría de portada](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49114078699): 30 combinaciones de Chromium/WebKit, cinco viewports y tres temas, con respaldo CSS; las pruebas principales también ejercitan WebGL.
- [Cotejo HTTP de producción](https://github.com/ArchaiosMagister/ScholaClassica/actions/runs/49117687939): 29 archivos de las aplicaciones públicas verificadas, incluidos los cuatro de la portada, sin discrepancias. No equivale a comprobar cada archivo o dispositivo.

## Conciliación de ramas
Las PR #198, #200 y #201 se cierran administrativamente: sus cabeceras eran ancestros íntegros de la línea publicada, sin commits exclusivos. No se eliminan ramas ni se reescribe historial.

La PR #203 (RC1) divergía de main y se mantiene hasta validar su sustitución. Su prueba PWA y su corrección de posiciones y selección única se recuperan sobre la línea actual, sin reintroducir la versión antigua de la superficie compartida. Candidata del paquete: `0.1.0-rc.2`. No es una publicación estable ni autoriza sustituir las copias locales de otras aplicaciones.

## Criterios de cierre
No ampliar catálogo de efectos ni funcionalidad. Corregir únicamente defectos comprobables, mantener acciones y geometría nativas, preservar datos, preferencias, licencias, movimiento reducido, aislamiento y recuperación sin red. No intervenir en corpus, algoritmos académicos ni aplicaciones excluidas.

Pendientes de validación: CI de RC2; instalación y actualización real de la PWA en iPad/iPhone, fluidez, consumo y temperatura en dispositivos físicos. No se contabilizan como pruebas realizadas.
