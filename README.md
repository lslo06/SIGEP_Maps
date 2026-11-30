# Módulo de mapas

Módulo independiente de React, Vite y JavaScript para visualizar mapas de calles, satélite y topográfico. Las tres vistas se solicitan al WMS de QGIS Server.

## Estructura

```text
src/
├── pages/
│   └── MapaPage.jsx
├── components/map/
│   ├── MapCanvas.jsx
│   ├── MapStatus.jsx
│   └── PredioSearch.jsx
├── api/
│   ├── server.mjs
│   └── Dockerfile
├── config/
│   └── map.js
├── App.jsx
└── main.jsx
```

- `MapaPage.jsx` compone la página y administra su estado.
- `MapCanvas.jsx` contiene Leaflet, el selector de fondos, la capa WMS, coordenadas y centrado.
- `MapStatus.jsx` contiene los mensajes de conexión y cobertura.
- `config/map.js` centraliza el centro, zoom y variables WMS.
- `App.jsx` funciona como punto de integración. El equipo puede importar `MapaPage` desde su enrutador existente.

## Instalación

```bash
pnpm install
```

## Configuración

Copia el ejemplo:

```bash
cp .env.example .env
```

Completa las variables públicas:

```env
VITE_QGIS_WMS_URL=https://qgis.example.org/ows/
VITE_QGIS_MAP=/ruta/al/proyecto/durango.qgz
```

No coloques contraseñas ni secretos en variables `VITE_*`, porque se publican en el navegador.

## Ejecución

```bash
pnpm dev
```

Para detener Vite, presiona `Ctrl + C` en la terminal donde se ejecuta.

## Integración en otro proyecto

Instala las dependencias:

```bash
pnpm add leaflet react-leaflet lucide-react
```

Importa la página desde el enrutador del proyecto:

```jsx
import MapaPage from "./pages/MapaPage"

// Ejemplo:
<Route path="/mapa" element={<MapaPage />} />
```

El CSS de Leaflet ya se importa desde `MapaPage.jsx`. Los estilos visuales del módulo están en `src/index.css`; pueden trasladarse al sistema de estilos compartido del proyecto.

## Comprobar el WMS

1. Inicia la aplicación después de configurar `.env`.
2. El indicador debe pasar de **Conectando WMS…** a **WMS conectado**.
3. Verifica en la pestaña de red del navegador que las solicitudes `GetMap` respondan con HTTP 200.
4. QGIS Server debe permitir solicitudes CORS desde el dominio de la aplicación y publicar las capas `OpenStreetMap`, `Esri World Imagery` y `Esri World Topo Map` en WMS.

Si el WMS falla, el mapa queda vacío y muestra el aviso de conexión. No hay fondos de respaldo ni solicitudes directas del navegador a servicios cartográficos externos. Las fuentes XYZ subyacentes de satélite y topográfico aún deben estar disponibles desde el servidor QGIS.

## Búsqueda de predios

La página consulta `GET /api/predios` y permite filtrar por clave catastral, IDs del predio, municipio, fundo, manzana, lote, código de estatus, superficie, libro, título y rango de fecha del título. Los filtros se combinan con AND; la API devuelve hasta 100 resultados como GeoJSON `FeatureCollection`, y el usuario selecciona uno para centrarlo y resaltarlo en el mapa. La búsqueda antigua `?clave=...` sigue aceptándose.

Los filtros de predios corresponden a las columnas actuales de `public.predios`. La consulta de folio, solicitante, estado y fechas del trámite está en la sección **Consultar expedientes** y usa las tablas del esquema de expediente.

## Alta inicial de expediente

Al seleccionar un resultado del mapa se puede iniciar un expediente provisional de titulación o de búsqueda de información. El servicio genera un folio, registra al solicitante, vincula uno o más predios e inserta el movimiento inicial en la bitácora. Los tipos, estados y etapas iniciales son una base de prototipo y requieren validación de la institución.

Antes de usar esta función en el servidor, ejecuta `sql/create_expedientes.sql` una vez en la base `sigep` como administrador. El script crea las tablas de solicitantes, expedientes, relación con predios y movimientos; también concede al usuario `sigep_editor` los permisos mínimos de lectura e inserción. Después copia `api/server.mjs` al servidor y reconstruye el contenedor de la API. El formulario no constituye un control de acceso: usa únicamente datos ficticios hasta implementar autenticación y permisos por rol.

## Consulta e historial de expedientes

La sección **Consultar expedientes** permite filtrar por folio, nombre del solicitante, clave/identificadores/ubicación/título del predio, estado y rango de fecha de recepción. Los resultados muestran datos resumidos; al abrir uno, la ficha presenta solicitante, predios vinculados, etapa y área actual, observación inicial y la línea de tiempo tomada de `movimientos_expediente`. La búsqueda devuelve hasta 100 coincidencias.

Este alcance cubre la consulta base de RF-009 y el historial disponible para RF-010. El sistema aún no registra cambios de etapa, documentos, pagos ni responsables autenticados; no permite avanzar o cerrar trámites. Esas acciones requieren reglas de transición, requisitos, permisos y responsables validados por la institución. Como la API todavía no autentica usuarios, este prototipo debe mantenerse con datos ficticios.

## Alta de predios

El formulario permite pegar WKT `POLYGON` o `MULTIPOLYGON`, o capturar coordenadas manualmente. La vista previa reconoce de 3 a 30 vértices, muestra la forma desde QGIS Server, pide confirmación y luego solicita la clave catastral y los atributos disponibles. La superficie se estima en la vista previa y el API la recalcula con PostGIS sobre `geography` antes de guardarla. El WKT se interpreta como longitud/latitud EPSG:4326; también se admite el prefijo `SRID=4326;`. El API cierra los anillos que falten, valida rangos y validez geométrica, conserva todas las partes del multipolígono y rechaza claves duplicadas. La cuenta PostgreSQL de la API requiere permisos de lectura e inserción en las tablas del prototipo; no usa el usuario administrador.

Para habilitar altas en un servidor existente:

1. Ejecuta `sql/create_api_editor.sql` en la base `sigep` con un administrador.
2. En `psql`, asigna una contraseña a la cuenta nueva con `\password sigep_editor`.
3. En el `.env` privado del contenedor `sigep-predio-api`, configura `DB_USER=sigep_editor` y la contraseña que asignaste. No publiques ese archivo ni guardes la contraseña en variables `VITE_*`.
4. Recrea el contenedor de la API con ese `.env` y prueba `/health`; luego registra un predio de prueba.

En desarrollo, Vite reenvía `/api` a `http://127.0.0.1:8100`. En el servidor, la API debe estar en la red Docker `qgis-server_default`, conectarse a `sigep-postgis:5432` y publicar el puerto `8100` solo en `127.0.0.1`. Para abrirla desde la computadora local, usa un túnel SSH al puerto 8100. La contraseña PostgreSQL se configura solo en el servidor, nunca en una variable `VITE_*`.

## Capa de predios y condición de medición

El botón **Mostrar predios** consulta `GET /api/predios/mapa` para el área visible, dibuja hasta 300 polígonos y permite seleccionar uno para ver sus datos. La carga se habilita desde el zoom 12 para limitar consultas grandes; al desplazar o acercar el mapa, se consulta la nueva área. La API requiere un índice espacial GiST.

El alta de predio permite guardar `estado_medicion` como `medido`, `no_medido` o `sin_confirmar`, además de `fecha_medicion` cuando se reporta una fecha. `sin_confirmar` es el valor inicial de los registros existentes; no interpreta el campo numérico `status` como dato de medición. La corrección geométrica está disponible desde un resultado de búsqueda; recalcula la superficie y conserva la geometría anterior/nueva, el motivo, el nombre capturado y la fecha en `predio_geometria_historial`. La asignación a topógrafo, visita de campo, evidencias, plano y cédula siguen pendientes porque pertenecen al flujo de trabajo y requieren coordinar datos con el módulo de campo.

Antes de publicar la condición de medición y la capa, aplica una sola vez `sql/add_predio_map_measurement.sql` en la base `sigep` como `sigep_admin`. Antes de publicar la corrección geométrica, aplica también `sql/add_predio_geometry_history.sql`; ese segundo script crea el historial y concede a `sigep_editor` únicamente actualización de geometría y superficie. Luego copia el nuevo `api/server.mjs` al servidor y reconstruye el contenedor de API. Los scripts son idempotentes y no reemplazan los polígonos actuales.
