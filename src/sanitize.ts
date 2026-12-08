import DOMPurify from "dompurify"

export interface SanitizedSvg {
  /** Safe markup for a single `<svg>` root, ready for `innerHTML`. */
  html: string
  /** `<title>` text when the drawing has one, for `aria-label`. */
  title?: string
}

/**
 * Tags that may not survive sanitizing even though DOMPurify's SVG profile
 * might keep them. `<foreignObject>` can host HTML, and the rest pull in
 * documents or media from outside the drawing.
 */
const FORBID_TAGS = [
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  "audio",
  "video",
  "canvas",
  "link",
  "meta",
  "base",
  "form",
  "input",
  "button",
  "textarea",
  "select",
]

const FORBID_ATTR = ["srcset", "ping", "formaction", "action", "method"]

/**
 * DOMPurify's SVG profile drops these because they can retarget something
 * after sanitizing. They are useful in drawings, so they are allowed back and
 * then checked in `harden`: `<use>`/`href` may only point inside the document,
 * and animation may not target a URL or an event handler.
 */
const ALLOW_TAGS = ["style", "use", "animate", "animatetransform", "animatemotion", "set"]

/**
 * Turn model-authored SVG source into markup that is safe to put inline in the
 * app, or `undefined` when the source is not a drawable SVG.
 *
 * Defence in depth: parse + reject non-SVG XML, run DOMPurify with the SVG
 * profile, namespace ids so blocks do not collide, then strip the few URL and
 * animation escapes that survive sanitizing.
 */
export function sanitizeSvg(source: string): SanitizedSvg | undefined {
  const raw = source.trim()
  // Cheap rejection before paying for two parses.
  if (!raw || !/<svg[\s>]/i.test(raw)) return undefined

  const parsed = parseSvg(raw)
  if (!parsed) return undefined

  const clean = DOMPurify.sanitize(parsed.outerHTML, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ALLOW_TAGS,
    // DOMPurify drops SMIL's `from`/`to`; `harden` removes the unsafe targets.
    ADD_ATTR: ["from", "to"],
    FORBID_TAGS,
    FORBID_ATTR,
    RETURN_DOM_FRAGMENT: true,
  }) as unknown as DocumentFragment

  // Work on the sanitized live nodes rather than re-parsing: the HTML parser
  // has already restored SVG element and attribute casing here.
  const svg = clean.firstElementChild
  if (!svg || svg.localName !== "svg") return undefined

  namespaceIds(svg, `s${hash(raw)}`)
  harden(svg)

  if (!svg.getAttribute("xmlns")) svg.setAttribute("xmlns", "http://www.w3.org/2000/svg")

  const title = svg.querySelector("title")?.textContent?.trim() || undefined
  return { html: svg.outerHTML, title }
}

function parseSvg(source: string): Element | undefined {
  let doc: Document
  try {
    doc = new DOMParser().parseFromString(source, "image/svg+xml")
  } catch {
    return undefined
  }
  if (doc.getElementsByTagName("parsererror").length > 0) return undefined
  const root = doc.documentElement
  if (!root || root.localName !== "svg") return undefined
  return root
}

/**
 * Give every id a per-block prefix and rewrite the references to it, so two
 * drawings that both use `id="a"` do not fight over `url(#a)`.
 */
function namespaceIds(root: Element, prefix: string) {
  const ids = new Set<string>()
  for (const el of root.querySelectorAll("[id]")) {
    const id = el.getAttribute("id")
    if (id) ids.add(id)
  }
  if (ids.size === 0) return

  const rename = new Map([...ids].map((id) => [id, `${prefix}-${id}`]))
  // Longer ids first so `#gradient2` is not eaten by `#gradient`.
  const ordered = [...rename.keys()].sort((a, b) => b.length - a.length)
  const patterns = ordered.map((id) => [id, new RegExp(`#${escapeRegExp(id)}(?![\\w:.-])`, "g")] as const)

  for (const el of root.querySelectorAll("[id]")) {
    const id = el.getAttribute("id")
    if (id) el.setAttribute("id", rename.get(id)!)
  }

  const rewrite = (text: string) => {
    let out = text
    for (const [id, pattern] of patterns) out = out.replace(pattern, `#${rename.get(id)}`)
    return out
  }

  for (const el of root.querySelectorAll("*")) {
    for (const attr of [...el.attributes]) {
      if (attr.name === "id") continue
      if (attr.value.includes("#")) el.setAttribute(attr.name, rewrite(attr.value))
    }
    if (el.localName === "style" && el.textContent) el.textContent = rewrite(el.textContent)
  }
}

function harden(root: Element) {
  for (const el of root.querySelectorAll("*")) {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase()
      const value = attr.value.trim()

      if (name.startsWith("on")) {
        el.removeAttribute(attr.name)
        continue
      }

      if (name === "href" || name === "xlink:href" || name === "src") {
        if (!isLocalReference(value) && !isSafeImage(value)) el.removeAttribute(attr.name)
        continue
      }

      if (name === "style") {
        el.setAttribute(attr.name, scrubCss(value))
        continue
      }
    }

    if (el.localName === "style" && el.textContent) {
      el.textContent = scrubCss(el.textContent)
    }

    // SMIL can retarget an attribute after sanitizing, including `href`.
    if (el.localName === "set" || el.localName === "animate" || el.localName === "animatemotion" || el.localName === "animatetransform") {
      const target = el.getAttribute("attributeName")?.trim().toLowerCase() ?? ""
      const to = el.getAttribute("to")?.trim().toLowerCase() ?? ""
      // DOMPurify drops `attributeName` from `<set>`; an animation with no
      // target does nothing, so it is cheaper to remove than to keep.
      if (!target || target.startsWith("on") || /^(href|xlink:href|src)$/.test(target) || to.startsWith("javascript:")) {
        el.remove()
      }
    }
  }
}

function isLocalReference(value: string) {
  return value.startsWith("#")
}

function isSafeImage(value: string) {
  return /^data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(value)
}

function scrubCss(css: string) {
  return css
    .replace(/@import[^;]*;?/gi, "")
    .replace(/expression\s*\(/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi, (match, _quote: string, target: string) =>
      target.trim().startsWith("#") ? match : "none",
    )
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function hash(text: string) {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 0x01000193)
  }
  return (value >>> 0).toString(36)
}
