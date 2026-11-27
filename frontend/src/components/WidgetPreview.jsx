import { useState } from 'react'
import WidgetSurface from '@shared/widget-surface/WidgetSurface.jsx'
import { resolveMediaUrl, resolveWebEmbedUrl } from '../lib/api'
import PdfViewer from './PdfViewer'

function mediaSrc(props, { preferDirect = false } = {}) {
  return resolveMediaUrl(props.src || props.url || '', { preferDirect })
}

function Placeholder({ title, hint, dark = true }) {
  return (
    <div
      className="grid h-full w-full place-items-center rounded-[inherit] px-3 text-center text-sm font-semibold"
      style={{
        background: dark
          ? 'linear-gradient(155deg, #121826 0%, #1a2332 100%)'
          : 'linear-gradient(180deg, #fff 0%, #f7f9fc 100%)',
        color: dark ? '#fff' : '#111827',
        border: dark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(15,23,42,0.08)',
      }}
    >
      {title}
      {hint ? <span className="mt-1 text-xs font-normal opacity-70">{hint}</span> : null}
    </div>
  )
}

const SHARED_TYPES = new Set([
  'clock',
  'calendar',
  'dashboard',
  'heading',
  'text',
  'notes',
  'news',
  'quotes',
  'image',
])

/**
 * Editor canvas preview — uses the same WidgetSurface as the live player
 * so publish and editor stay pixel-aligned for shared widget types.
 */
export default function WidgetPreview({ widget, pageBackground = '#ffffff' }) {
  const { type, props = {} } = widget
  const [now] = useState(() => new Date())

  if (SHARED_TYPES.has(type)) {
    return (
      <WidgetSurface
        widget={widget}
        pageBackground={pageBackground}
        now={now}
        resolveMediaUrl={resolveMediaUrl}
      />
    )
  }

  if (type === 'web') {
    if (props.url) {
      const embedSrc = resolveWebEmbedUrl(props.url)
      const direct = /powerbi\.com|fabric\.microsoft\.com/i.test(props.url)
      return (
        <div className="h-full w-full overflow-hidden rounded-[inherit] border border-black/10 bg-white">
          <iframe
            title={props.title || 'Web'}
            src={embedSrc}
            className="h-full w-full border-0 bg-white"
            referrerPolicy={direct ? 'strict-origin-when-cross-origin' : 'no-referrer'}
            allow="fullscreen; clipboard-read; clipboard-write; encrypted-media"
            allowFullScreen
          />
        </div>
      )
    }
    return <Placeholder title="Web" hint="Add a website URL in Properties" />
  }

  if (type === 'video') {
    const src = mediaSrc(props, { preferDirect: true })
    const loop = props.loop !== false && props.playback !== 'once'
    if (src) {
      return (
        <div className="h-full w-full overflow-hidden rounded-[inherit] bg-black">
          <video
            key={`${src}|${loop ? 'loop' : 'once'}`}
            src={src}
            className="h-full w-full"
            style={{ objectFit: props.fit || 'cover' }}
            muted
            playsInline
            autoPlay
            loop={loop}
            preload="auto"
          />
        </div>
      )
    }
    return <Placeholder title="Video" hint="Select media in Properties" />
  }

  if (type === 'pdf') {
    return (
      <PdfViewer
        rawUrl={props.src || props.url || ''}
        title={props.title || 'PDF'}
        shellClass="h-full w-full overflow-hidden rounded-[inherit] border border-black/10 bg-[#111827] text-white"
      />
    )
  }

  if (type === 'weather') {
    return (
      <div className="ps-surface h-full w-full">
        <div className="widget accent dark-page" style={{ display: 'flex', alignItems: 'center', paddingLeft: 22 }}>
          <div>
            <div style={{ fontSize: 40, fontWeight: 800 }}>{props.temp ?? 28}°C</div>
            <div style={{ opacity: 0.58, fontSize: 14 }}>{props.condition || 'Partly Cloudy'}</div>
          </div>
        </div>
      </div>
    )
  }

  return <Placeholder title={type} />
}

export { isLightBackground } from '@shared/widget-surface/WidgetSurface.jsx'
