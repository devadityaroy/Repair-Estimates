import { forwardRef, useImperativeHandle, useRef, useState, type WheelEvent, type MouseEvent } from 'react'
import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'
import type { ClaimPhoto, Inconsistency } from '@/types/claim'

export interface PhotoLightboxHandle {
  open: (photoId: string) => void
}

interface PhotoLightboxProps {
  photos: ClaimPhoto[]
  inconsistencies: Inconsistency[]
}

const MIN_ZOOM = 1
const MAX_ZOOM = 4

/**
 * Note on color choices below: the fullscreen viewer intentionally uses
 * fixed neutral black/white (not the `ink`/`paper` theme tokens). Those
 * tokens flip meaning between themes (ink = dark-on-light, light-on-dark),
 * but a photo-viewing scrim should always stay a dark backdrop with light
 * chrome regardless of the app's theme — the same convention any photo
 * viewer (Lightroom, Photos, etc.) follows.
 */
export const PhotoLightbox = forwardRef<PhotoLightboxHandle, PhotoLightboxProps>(function PhotoLightbox(
  { photos, inconsistencies },
  ref,
) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const dragState = useRef<{ dragging: boolean; startX: number; startY: number; originX: number; originY: number }>({
    dragging: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  })

  useImperativeHandle(ref, () => ({
    open: (photoId: string) => {
      setActiveId(photoId)
      setZoom(1)
      setOffset({ x: 0, y: 0 })
    },
  }))

  const activePhoto = photos.find((p) => p.id === activeId) ?? null
  const bboxesFor = (photoId: string) => inconsistencies.filter((i) => i.photoCitation?.photoId === photoId)

  function handleWheel(e: WheelEvent<HTMLDivElement>) {
    e.preventDefault()
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z - e.deltaY * 0.0015)))
  }

  function handleMouseDown(e: MouseEvent<HTMLDivElement>) {
    if (zoom <= 1) return
    dragState.current = { dragging: true, startX: e.clientX, startY: e.clientY, originX: offset.x, originY: offset.y }
  }
  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    if (!dragState.current.dragging) return
    const dx = e.clientX - dragState.current.startX
    const dy = e.clientY - dragState.current.startY
    setOffset({ x: dragState.current.originX + dx, y: dragState.current.originY + dy })
  }
  function endDrag() {
    dragState.current.dragging = false
  }

  function close() {
    setActiveId(null)
  }

  if (photos.length === 0) {
    return (
      <p className="rounded-md border border-slate-faint bg-paper p-4 text-sm text-slate">
        No photos were submitted with this claim.
      </p>
    )
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((photo) => {
          const flags = bboxesFor(photo.id)
          return (
            <button
              key={photo.id}
              onClick={() => {
                setActiveId(photo.id)
                setZoom(1)
                setOffset({ x: 0, y: 0 })
              }}
              className="group relative aspect-square overflow-hidden rounded-md border border-slate-faint bg-paper transition-shadow hover:shadow-raised focus:outline-none focus:ring-2 focus:ring-case"
            >
              {photo.url ? (
                <img src={photo.url} alt={photo.label} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-slate-light">
                  {photo.label}
                </div>
              )}
              {flags.map((f) => (
                <span
                  key={f.id}
                  className="absolute rounded-sm border-2 border-rust"
                  style={{
                    left: `${f.photoCitation!.bbox.x * 100}%`,
                    top: `${f.photoCitation!.bbox.y * 100}%`,
                    width: `${f.photoCitation!.bbox.width * 100}%`,
                    height: `${f.photoCitation!.bbox.height * 100}%`,
                  }}
                  aria-hidden
                />
              ))}
              <span className="absolute bottom-0 left-0 right-0 truncate bg-black/70 px-1.5 py-1 text-left font-mono text-[10px] text-white">
                {photo.label}
              </span>
              {flags.length > 0 && (
                <span className="absolute right-1 top-1 rounded-full bg-rust px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                  {flags.length} flag{flags.length > 1 ? 's' : ''}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {activePhoto && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95 animate-fade-in">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <p className="truncate font-mono text-xs text-white/80">{activePhoto.label}</p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 0.5))}
                className="rounded-md border border-white/20 p-1.5 text-white transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-case"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
              <span className="w-10 text-center font-mono text-xs text-white/80">{Math.round(zoom * 100)}%</span>
              <button
                onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 0.5))}
                className="rounded-md border border-white/20 p-1.5 text-white transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-case"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
              <button
                onClick={() => {
                  setZoom(1)
                  setOffset({ x: 0, y: 0 })
                }}
                className="rounded-md border border-white/20 p-1.5 text-white transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-case"
                aria-label="Reset zoom"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
              <button
                onClick={close}
                className="rounded-md border border-white/20 p-1.5 text-white transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-case"
                aria-label="Close"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          </div>

          <div
            className="relative flex-1 overflow-hidden"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={endDrag}
            onMouseLeave={endDrag}
            style={{ cursor: zoom > 1 ? 'grab' : 'default' }}
          >
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                transition: dragState.current.dragging ? 'none' : 'transform 120ms ease-out',
              }}
            >
              <div className="relative">
                {activePhoto.url && (
                  <img
                    src={activePhoto.url}
                    alt={activePhoto.label}
                    className="max-h-[75vh] max-w-[90vw] select-none"
                    draggable={false}
                  />
                )}
                {bboxesFor(activePhoto.id).map((f) => (
                  <div
                    key={f.id}
                    className="absolute rounded-sm border-2 border-rust shadow-[0_0_0_2000px_rgba(0,0,0,0.45)]"
                    style={{
                      left: `${f.photoCitation!.bbox.x * 100}%`,
                      top: `${f.photoCitation!.bbox.y * 100}%`,
                      width: `${f.photoCitation!.bbox.width * 100}%`,
                      height: `${f.photoCitation!.bbox.height * 100}%`,
                    }}
                  >
                    <span className="absolute -top-6 left-0 whitespace-nowrap rounded bg-rust px-1.5 py-0.5 font-mono text-[10px] text-white">
                      {f.photoCitation!.note}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="px-4 pb-3 text-center font-mono text-[10px] text-white/50 sm:px-6">
            Scroll to zoom · drag to pan when zoomed
          </p>
        </div>
      )}
    </>
  )
})
