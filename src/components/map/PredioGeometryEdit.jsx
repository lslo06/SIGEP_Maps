import { useMemo, useState } from "react"
import { AlertCircle, Check, LoaderCircle, MapPinned, X } from "lucide-react"
import { calculateFeatureArea, parseWktFeature, PreviewMap } from "./PredioCreate"

function toWkt(geometry) {
  const ringToText = (ring) => `(${ring.map(([longitude, latitude]) => `${longitude} ${latitude}`).join(", ")})`
  const polygonToText = (polygon) => `(${polygon.map(ringToText).join(", ")})`
  return geometry.type === "Polygon"
    ? `POLYGON ${polygonToText(geometry.coordinates)}`
    : `MULTIPOLYGON (${geometry.coordinates.map(polygonToText).join(", ")})`
}

export default function PredioGeometryEdit({ feature, onClose, onUpdated }) {
  const [wkt, setWkt] = useState(() => toWkt(feature.geometry))
  const [actor, setActor] = useState("")
  const [reason, setReason] = useState("")
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)
  const parsed = useMemo(() => parseWktFeature(wkt), [wkt])
  const area = useMemo(() => calculateFeatureArea(parsed.feature), [parsed.feature])

  async function submit(event) {
    event.preventDefault()
    if (!parsed.feature) return setMessage(parsed.error || "Corrige el formato del polígono.")
    if (!actor.trim()) return setMessage("Escribe el nombre de quien realiza el cambio.")
    if (!reason.trim()) return setMessage("Explica el motivo de la corrección.")
    setSaving(true)
    setMessage("")
    try {
      const response = await fetch(`/api/predios/${feature.properties.id}/geometria`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ geometry: parsed.feature.geometry, actor: actor.trim(), motivo: reason.trim() }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error || "No fue posible actualizar el polígono.")
      onUpdated(payload)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No fue posible conectar con el servidor.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="create-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="create-dialog geometry-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-geometry-title">
        <header className="create-dialog-header">
          <span className="create-dialog-icon"><MapPinned size={19} /></span>
          <div className="create-dialog-heading"><span>CORRECCIÓN CARTOGRÁFICA · DATOS DE PRUEBA</span><h2 id="edit-geometry-title">Actualizar polígono</h2></div>
          <button className="dialog-close" type="button" aria-label="Cerrar" disabled={saving} onClick={onClose}><X size={19} /></button>
        </header>
        <div className="create-dialog-body">
          <p className="dialog-description">Corrige el WKT del predio y revisa la vista previa. El sistema conservará la geometría anterior en el historial.</p>
          <div className="expediente-predio-card"><strong>{feature.properties.clave_catastral}</strong><span>Superficie actual: {Number(feature.properties.superficie ?? 0).toLocaleString("es-MX", { maximumFractionDigits: 2 })} m²</span></div>
          <form onSubmit={submit}>
            <div className="geometry-edit-layout">
              <div className="wkt-editor">
                <label className="wkt-label" htmlFor="edit-predio-wkt">Geometría nueva · POLYGON o MULTIPOLYGON</label>
                <textarea id="edit-predio-wkt" value={wkt} onChange={(event) => setWkt(event.target.value)} spellCheck="false" />
                {parsed.feature
                  ? <p className="wkt-valid"><Check size={15} />{parsed.vertexCount} vértices · superficie aproximada {area.toFixed(2)} m² · EPSG:4326</p>
                  : <p className="wkt-error"><AlertCircle size={15} />{parsed.error}</p>}
              </div>
              <PreviewMap feature={parsed.feature} vertexCount={parsed.vertexCount} />
            </div>
            <div className="geometry-edit-fields">
              <label className="form-field"><span>Nombre de quien registra <b>*</b></span><input required maxLength={200} value={actor} onChange={(event) => setActor(event.target.value)} /></label>
              <label className="form-field"><span>Motivo de la corrección <b>*</b></span><input required maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
            </div>
            <p className="expediente-prototype-note">El historial registra el nombre capturado, el motivo y las geometrías anterior y nueva. No sustituye una bitácora autenticada institucional.</p>
            {message && <p className="dialog-error" role="alert"><AlertCircle size={16} />{message}</p>}
            <footer className="dialog-footer"><button className="secondary-action" type="button" disabled={saving} onClick={onClose}>Cancelar</button><button className="primary-action" type="submit" disabled={saving || !parsed.feature}>{saving ? <><LoaderCircle className="spin" size={16} /> Guardando…</> : <>Guardar corrección <Check size={16} /></>}</button></footer>
          </form>
        </div>
      </section>
    </div>
  )
}
