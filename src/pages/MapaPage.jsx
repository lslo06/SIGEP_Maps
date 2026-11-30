import { useCallback, useState } from "react"
import {
  Check,
  Map as MapIcon,
  MapPinned,
  Mountain,
  Plus,
  Satellite,
  Server,
  X,
} from "lucide-react"
import MapCanvas from "../components/map/MapCanvas"
import PredioSearch from "../components/map/PredioSearch"
import PredioCreate from "../components/map/PredioCreate"
import ExpedienteCreate from "../components/map/ExpedienteCreate"
import ExpedienteSearch from "../components/map/ExpedienteSearch"
import PredioGeometryEdit from "../components/map/PredioGeometryEdit"
import PredioGeometryHistory from "../components/map/PredioGeometryHistory"
import {
  ConnectionStatus,
  CoverageNotice,
  WmsWarning,
} from "../components/map/MapStatus"
import { BASEMAPS, isWmsConfigured, wmsConfig } from "../config/map"
import "leaflet/dist/leaflet.css"

export default function MapaPage() {
  const [status, setStatus] = useState(
    isWmsConfigured ? "connecting" : "unconfigured",
  )
  const [basemap, setBasemap] = useState("streets")
  const [searchFeature, setSearchFeature] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createMessage, setCreateMessage] = useState("")
  const [expedientePredio, setExpedientePredio] = useState(null)
  const [expedienteCreated, setExpedienteCreated] = useState(null)
  const [geometryEditFeature, setGeometryEditFeature] = useState(null)
  const [geometryHistoryFeature, setGeometryHistoryFeature] = useState(null)
  const [geometryMessage, setGeometryMessage] = useState("")
  const [geometryUpdatedFeature, setGeometryUpdatedFeature] = useState(null)
  const [geometryRevision, setGeometryRevision] = useState(0)
  const handleWmsLoad = useCallback(() => setStatus("connected"), [])
  const handleWmsError = useCallback(() => setStatus("error"), [])

  const basemapOptions = [
    { id: "streets", label: "Calles", detail: "QGIS Server", Icon: MapIcon },
    {
      id: "satellite",
      label: "Satélite",
      detail: "QGIS Server",
      Icon: Satellite,
    },
    {
      id: "topographic",
      label: "Topográfico",
      detail: "QGIS Server",
      Icon: Mountain,
    },
  ]

  return (
    <main className="map-page">
      <header className="page-header">
        <div className="brand">
          <div className="brand-mark">DGO</div>
          <div>
            <strong>Gestión territorial</strong>
            <span>Módulo cartográfico</span>
          </div>
        </div>
      </header>

      <div className="page-content">
        <div className="section-title">
          <div>
            <span>INFORMACIÓN GEOGRÁFICA</span>
            <h1>Mapa territorial</h1>
            <p>
              Consulta la cartografía disponible y la conexión al servicio
              geográfico.
            </p>
          </div>
          <div className="section-actions">
            <button className="new-predio-button" type="button" onClick={() => { setCreateMessage(""); setCreateOpen(true) }}>
              <Plus size={16} /> Registrar predio
            </button>
            <ConnectionStatus status={status} />
          </div>
        </div>

        {createMessage && <div className="create-success" role="status"><span><Check size={16} /></span><div><strong>Predio registrado</strong><small>Clave {createMessage} · el polígono quedó resaltado en el mapa.</small></div><button type="button" aria-label="Cerrar aviso" onClick={() => setCreateMessage("")}><X size={16} /></button></div>}
        {geometryMessage && <div className="create-success" role="status"><span><Check size={16} /></span><div><strong>Geometría actualizada</strong><small>{geometryMessage}</small></div><button type="button" aria-label="Cerrar aviso" onClick={() => setGeometryMessage("")}><X size={16} /></button></div>}
        {expedienteCreated && <div className="create-success expediente-success" role="status"><span><Check size={16} /></span><div><strong>Expediente creado · {expedienteCreated.folio}</strong><small>{expedienteCreated.tipo_tramite.replaceAll("_", " ")} · {expedienteCreated.predios?.map((predio) => predio.clave_catastral).join(", ")}</small></div><button type="button" aria-label="Cerrar aviso" onClick={() => setExpedienteCreated(null)}><X size={16} /></button></div>}

        <CoverageNotice />
        <WmsWarning status={status} />

        <PredioSearch
          onResult={setSearchFeature}
          updatedFeature={geometryUpdatedFeature}
          onEditGeometry={setGeometryEditFeature}
          onShowGeometryHistory={setGeometryHistoryFeature}
          onStartExpediente={(feature) => {
            setExpedienteCreated(null)
            setExpedientePredio(feature)
          }}
        />

        <ExpedienteSearch />
        <section className="basemap-picker" aria-label="Elegir tipo de mapa">
          <div className="basemap-picker-heading">
            <strong>Tipo de mapa</strong>
            <span>Selecciona el fondo cartográfico</span>
          </div>
          <div
            className="basemap-options"
            role="group"
            aria-label="Mapas de fondo"
          >
            {basemapOptions.map(({ id, label, detail, Icon }) => (
              <button
                className={`basemap-option ${basemap === id ? "selected" : ""}`}
                type="button"
                key={id}
                aria-pressed={basemap === id}
                onClick={() => setBasemap(id)}
              >
                <Icon size={18} />
                <span>
                  <strong>{label}</strong>
                  <small>{detail}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
        <MapCanvas
          basemap={basemap}
          searchFeature={searchFeature}
          onParcelSelect={setSearchFeature}
          parcelReloadKey={geometryRevision}
          onWmsLoad={handleWmsLoad}
          onWmsError={handleWmsError}
        />

        <div className="map-meta">
          <article>
            <MapPinned size={19} />
            <div>
              <span>CENTRO INICIAL</span>
              <strong>Durango, México</strong>
              <small>24.56° N, 104.68° O · Zoom 7</small>
            </div>
          </article>
          <article>
            <Server size={19} />
            <div>
              <span>ORIGEN DE DATOS</span>
              <strong>QGIS Server · WMS</strong>
              <small>
                {isWmsConfigured
                  ? BASEMAPS[basemap].layer
                  : "Capa pendiente de configurar"}
              </small>
            </div>
          </article>
        </div>
      </div>
      {createOpen && (
        <PredioCreate
          onClose={() => setCreateOpen(false)}
          onCreated={(feature) => {
            setSearchFeature(feature)
            setCreateOpen(false)
            setCreateMessage(feature.properties.clave_catastral)
          }}
        />
      )}
      {expedientePredio && (
        <ExpedienteCreate
          predioFeature={expedientePredio}
          onClose={() => setExpedientePredio(null)}
          onCreated={(expediente) => {
            setExpedientePredio(null)
            setExpedienteCreated(expediente)
          }}
        />
      )}
      {geometryEditFeature && (
        <PredioGeometryEdit
          feature={geometryEditFeature}
          onClose={() => setGeometryEditFeature(null)}
          onUpdated={(feature) => {
            setSearchFeature(feature)
            setGeometryUpdatedFeature(feature)
            setGeometryRevision((revision) => revision + 1)
            setGeometryEditFeature(null)
            setGeometryMessage(`${feature.properties.clave_catastral} · superficie recalculada: ${Number(feature.properties.superficie).toLocaleString("es-MX", { maximumFractionDigits: 2 })} m²`)
          }}
        />
      )}
      {geometryHistoryFeature && (
        <PredioGeometryHistory
          feature={geometryHistoryFeature}
          onClose={() => setGeometryHistoryFeature(null)}
        />
      )}
    </main>
  )
}
