import { useEffect, useState } from "react"
import { AlertCircle, Clock3, LoaderCircle, X } from "lucide-react"

function formatDate(value) {
  return value ? new Date(value).toLocaleString("es-MX") : "Fecha desconocida"
}

export default function PredioGeometryHistory({ feature, onClose }) {
  const [changes, setChanges] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    async function loadHistory() {
      try {
        const response = await fetch(`/api/predios/${feature.properties.id}/historial-geometria`, { signal: controller.signal })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(payload.error || "No fue posible consultar el historial.")
        setChanges(Array.isArray(payload.cambios) ? payload.cambios : [])
      } catch (error) {
        if (error.name !== "AbortError") setMessage(error instanceof Error ? error.message : "No fue posible consultar el historial.")
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadHistory()
    return () => controller.abort()
  }, [feature.properties.id])

  return (
    <div className="create-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="create-dialog geometry-history-dialog" role="dialog" aria-modal="true" aria-labelledby="geometry-history-title">
        <header className="create-dialog-header">
          <span className="create-dialog-icon"><Clock3 size={19} /></span>
          <div className="create-dialog-heading"><span>TRAZABILIDAD CARTOGRÁFICA</span><h2 id="geometry-history-title">Historial de geometría</h2></div>
          <button className="dialog-close" type="button" aria-label="Cerrar" onClick={onClose}><X size={19} /></button>
        </header>
        <div className="create-dialog-body">
          <div className="expediente-predio-card"><strong>{feature.properties.clave_catastral}</strong><span>Correcciones registradas: {changes.length}</span></div>
          {loading && <p className="history-loading"><LoaderCircle className="spin" size={16} /> Consultando historial…</p>}
          {message && <p className="dialog-error" role="alert"><AlertCircle size={16} />{message}</p>}
          {!loading && !message && changes.length === 0 && <p className="history-empty">Este predio todavía no tiene correcciones geométricas registradas.</p>}
          {changes.length > 0 && <ol className="geometry-history-list">{changes.map((change) => <li key={change.id}>
            <span className="timeline-dot" />
            <div><strong>{formatDate(change.fecha_cambio)}</strong><p>{change.motivo}</p><small>Registró: {change.actor}</small><small>Superficie: {Number(change.superficie_anterior ?? 0).toLocaleString("es-MX", { maximumFractionDigits: 2 })} → {Number(change.superficie_nueva).toLocaleString("es-MX", { maximumFractionDigits: 2 })} m²</small></div>
          </li>)}</ol>}
          <p className="expediente-prototype-note">El historial conserva las formas anterior y nueva en la base. Los nombres capturados no están vinculados a cuentas autenticadas.</p>
          <footer className="dialog-footer"><button className="secondary-action" type="button" onClick={onClose}>Cerrar</button></footer>
        </div>
      </section>
    </div>
  )
}
