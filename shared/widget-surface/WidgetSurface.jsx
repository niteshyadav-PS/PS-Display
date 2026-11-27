import { useLayoutEffect, useRef, useState } from 'react'
import './widget-surface.css'

function parseHex(color) {
  if (!color || typeof color !== 'string') return null
  const raw = color.trim().replace('#', '')
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(raw)) return null
  const hex =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  }
}

export function isLightBackground(color) {
  const rgb = parseHex(color)
  if (!rgb) return true
  return (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000 > 155
}

function faceSize(inner) {
  return {
    w: Math.ceil(inner.scrollWidth) + 4,
    h: Math.ceil(inner.scrollHeight) + 4,
  }
}

function fitFace(outer, inner, setStretch) {
  const natural = faceSize(inner)
  const boxW = outer.clientWidth
  const boxH = outer.clientHeight
  if (!natural.w || !natural.h || !boxW || !boxH) return
  const x = boxW / natural.w
  const y = boxH / natural.h
  setStretch((prev) =>
    Math.abs(prev.x - x) < 0.01 && Math.abs(prev.y - y) < 0.01 ? prev : { x, y }
  )
}

function ClockWidget({ clearClass, now }) {
  const outerRef = useRef(null)
  const innerRef = useRef(null)
  const [stretch, setStretch] = useState({ x: 1, y: 1 })
  const tick = now instanceof Date ? now : new Date()
  const hour = tick.getHours()
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
  const dateLabel = tick.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return undefined
    const fit = () => fitFace(outer, inner, setStretch)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(outer)
    return () => observer.disconnect()
  }, [greeting, dateLabel])

  return (
    <div ref={outerRef} className={`${clearClass} clock`}>
      <div
        ref={innerRef}
        className="clock-face"
        style={{ transform: `scale(${stretch.x}, ${stretch.y})`, transformOrigin: 'top left' }}
      >
        <div className="greeting">Good {greeting}</div>
        <div className="time">{tick.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        <div className="date-line">{dateLabel}</div>
      </div>
    </div>
  )
}

function QuoteWidget({ clearClass, props }) {
  const outerRef = useRef(null)
  const innerRef = useRef(null)
  const [stretch, setStretch] = useState({ x: 1, y: 1 })
  const quote = props.body || props.quote || ''
  const byline = [props.author || props.title || '', props.role || ''].filter(Boolean).join(' · ')

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return undefined
    const fit = () => fitFace(outer, inner, setStretch)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(outer)
    return () => observer.disconnect()
  }, [quote, byline])

  return (
    <div ref={outerRef} className={`${clearClass} quote`}>
      <div
        ref={innerRef}
        className="quote-face"
        style={{ transform: `scale(${stretch.x}, ${stretch.y})`, transformOrigin: 'top left' }}
      >
        <p>{quote}</p>
        {byline ? <cite>— {byline}</cite> : null}
      </div>
    </div>
  )
}

function ImageWidget({ props, resolveMediaUrl }) {
  const [failed, setFailed] = useState(false)
  const src = resolveMediaUrl ? resolveMediaUrl(props.src || props.url) : props.src || props.url || ''
  if (!src || failed) {
    return (
      <div className="widget content light-page" style={{ display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <strong>{props.title || 'Image'}</strong>
        <span className="muted small">{failed ? 'File missing — re-upload in Media Library' : 'Select media'}</span>
      </div>
    )
  }
  return (
    <div className="widget media clear">
      <img
        src={src}
        alt={props.title || 'Image'}
        style={{ objectFit: props.fit || 'cover' }}
        onError={() => setFailed(true)}
      />
    </div>
  )
}

/**
 * One widget renderer for editor + live player so both views stay identical.
 * Returns null for types the host app should render itself (video/pdf/web/weather).
 */
export default function WidgetSurface({
  widget,
  pageBackground = '#ffffff',
  now,
  resolveMediaUrl,
}) {
  const { type, props = {} } = widget
  const pageLight = isLightBackground(pageBackground)
  const accentClass = pageLight ? 'widget accent light-page' : 'widget accent dark-page'
  const contentClass = pageLight ? 'widget content light-page' : 'widget content dark-page'
  const clearClass = pageLight ? 'widget clear light-page' : 'widget clear dark-page'
  const tick = now || new Date()

  let inner = null

  if (type === 'clock') {
    inner = <ClockWidget clearClass={clearClass} now={tick} />
  } else if (type === 'calendar') {
    const items = Array.isArray(props.items) ? props.items : []
    inner = (
      <div className={`${contentClass} calendar`}>
        <h3>{props.title || "Today's Schedule"}</h3>
        <ul>
          {items.map((item, i) => (
            <li
              key={`${item.time}-${i}`}
              style={item.color ? { borderLeft: `3px solid ${item.color}`, paddingLeft: 8 } : undefined}
            >
              <strong style={item.color ? { color: item.color } : undefined}>{item.time}</strong>
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </div>
    )
  } else if (type === 'dashboard') {
    const metrics = Array.isArray(props.metrics) ? props.metrics : []
    inner = (
      <div
        className={`${accentClass} kpi`}
        style={{
          gridTemplateColumns: `minmax(120px, 0.85fr) repeat(${Math.max(metrics.length, 1)}, minmax(0, 1fr))`,
        }}
      >
        <strong className="kpi-title">{props.title || 'Company KPIs'}</strong>
        {metrics.map((m, i) => (
          <div key={`${m.label}-${i}`} className={`metric${i > 0 ? ' with-rule' : ''}`}>
            <span>{m.label}</span>
            <b>{m.value}</b>
          </div>
        ))}
      </div>
    )
  } else if (type === 'heading') {
    const fontSize = Math.min(32, Math.max(8, Number(props.fontSize) || 32))
    const bold = props.bold !== false
    const align = props.align === 'center' || props.align === 'right' ? props.align : 'left'
    inner = (
      <div className={`${clearClass} heading-widget`} style={{ textAlign: align }}>
        <h2
          style={{
            fontSize,
            fontWeight: bold ? 800 : 500,
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            wordBreak: 'break-word',
          }}
        >
          {props.text || props.title || ''}
        </h2>
      </div>
    )
  } else if (type === 'text') {
    const body = props.body || props.text || ''
    const legacyTitle = !body && props.title ? props.title : ''
    const fontSize = Math.min(32, Math.max(8, Number(props.fontSize) || 16))
    const bold = Boolean(props.bold)
    const align = props.align === 'center' || props.align === 'right' ? props.align : 'left'
    inner = (
      <div className={`${clearClass} text-widget`} style={{ textAlign: align }}>
        {legacyTitle ? <h3>{legacyTitle}</h3> : null}
        <p
          style={{
            fontSize,
            fontWeight: bold ? 700 : 400,
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            wordBreak: 'break-word',
          }}
        >
          {body}
        </p>
      </div>
    )
  } else if (type === 'notes') {
    const items = Array.isArray(props.items)
      ? props.items
      : props.body
        ? [{ text: props.body }]
        : []
    inner = (
      <div className="widget notes">
        <div className="notes-title">{props.title || 'Notes'}</div>
        <ul>
          {items.map((item, i) => (
            <li key={i}>{typeof item === 'string' ? item : item.text || item.label}</li>
          ))}
        </ul>
      </div>
    )
  } else if (type === 'news') {
    const items = Array.isArray(props.items)
      ? props.items
      : props.body
        ? [{ headline: props.body }]
        : []
    inner = (
      <div className={`${accentClass} news`}>
        <div className="news-head">
          <strong>{props.title || 'Headlines'}</strong>
          <span>NEWS</span>
        </div>
        <ul>
          {items.map((item, i) => (
            <li key={i}>
              <div className="news-line">{item.headline || item.label || item.text}</div>
              {item.source ? <div className="muted small">{item.source}</div> : null}
            </li>
          ))}
        </ul>
      </div>
    )
  } else if (type === 'quotes') {
    inner = <QuoteWidget clearClass={clearClass} props={props} />
  } else if (type === 'image') {
    inner = <ImageWidget props={props} resolveMediaUrl={resolveMediaUrl} />
  } else {
    return null
  }

  return <div className="ps-surface">{inner}</div>
}
