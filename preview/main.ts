import { sanitizeSvg } from "../src/sanitize"
import "./preview.css"

type Sample = {
  title: string
  note: string
  svg: string
}

const samples: Sample[] = [
  {
    title: "Flow chart (gradients, markers, <use>)",
    note: "Uses ids, defs, a marker, a gradient and a symbolized arrow.",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 150" font-family="Inter, system-ui" font-size="13">
      <title>Build pipeline</title>
      <defs>
        <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7c9cff"/>
          <stop offset="1" stop-color="#4f6ef0"/>
        </linearGradient>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="#6b7280"/>
        </marker>
        <symbol id="dot" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#fff"/></symbol>
      </defs>
      <g fill="url(#fill)" stroke="#3145c9" stroke-width="1.5">
        <rect x="10" y="45" rx="10" width="110" height="56"/>
        <rect x="155" y="45" rx="10" width="110" height="56"/>
        <rect x="300" y="45" rx="10" width="110" height="56"/>
      </g>
      <g fill="#fff" text-anchor="middle" font-weight="600">
        <text x="65" y="78">Build</text>
        <text x="210" y="78">Test</text>
        <text x="355" y="78">Ship</text>
      </g>
      <g stroke="#6b7280" stroke-width="2" marker-end="url(#arrow)">
        <line x1="122" y1="73" x2="150" y2="73"/>
        <line x1="267" y1="73" x2="295" y2="73"/>
      </g>
      <g>
        <use href="#dot" x="12" y="12" width="10" height="10"/>
        <use href="#dot" x="157" y="12" width="10" height="10"/>
        <use href="#dot" x="302" y="12" width="10" height="10"/>
      </g>
      <g fill="#6b7280" text-anchor="middle" font-size="11">
        <text x="75" y="121">cached</text>
        <text x="220" y="121">12 checks</text>
        <text x="365" y="121">main</text>
      </g>
    </svg>`,
  },
  {
    title: "Line art with currentColor",
    note: "Adapts to the surrounding text colour in light and dark panes.",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 110" fill="none">
      <title>Sensor loop</title>
      <style>
        .wire { stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
        .label { fill: currentColor; font: 12px Inter, system-ui; }
      </style>
      <rect x="8" y="30" width="70" height="50" rx="8" class="wire"/>
      <rect x="182" y="30" width="70" height="50" rx="8" class="wire"/>
      <path d="M78 55H182" class="wire" marker-end="none"/>
      <circle cx="130" cy="55" r="14" class="wire"/>
      <text x="43" y="100" text-anchor="middle" class="label">sensor</text>
      <text x="217" y="100" text-anchor="middle" class="label">controller</text>
      <text x="130" y="59" text-anchor="middle" class="label">15</text>
    </svg>`,
  },
  {
    title: "Two blocks, same ids",
    note: "Both gradients are `id=\"paint\"`; each should keep its own colours.",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60">
      <title>Warm</title>
      <defs><linearGradient id="paint"><stop offset="0" stop-color="#f97316"/><stop offset="1" stop-color="#facc15"/></linearGradient></defs>
      <rect width="200" height="60" rx="8" fill="url(#paint)"/>
    </svg>`,
  },
  {
    title: "Second block, same ids again",
    note: "Same markup, different drawing; warm colours should not leak here.",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60">
      <title>Cool</title>
      <defs><linearGradient id="paint"><stop offset="0" stop-color="#0ea5e9"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs>
      <rect width="200" height="60" rx="8" fill="url(#paint)"/>
    </svg>`,
  },
  {
    title: "Hostile input",
    note: "Script, event handler, remote image and javascript: link must all be gone; the shape stays.",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60">
      <title>Should not run anything</title>
      <script>document.title = "pwned"</script>
      <rect width="200" height="60" rx="8" fill="#22c55e" onload="document.title='pwned'" onclick="document.title='pwned'"/>
      <image href="https://example.com/tracker.png" width="60" height="60"/>
      <a href="javascript:document.title='pwned'"><text x="12" y="36" font-size="14" fill="#fff">click me</text></a>
    </svg>`,
  },
]

const checks: [string, boolean][] = []

function mount(sample: Sample, container: HTMLElement) {
  const result = sanitizeSvg(sample.svg)
  const shell = document.createElement("section")
  shell.className = "sample"

  const head = document.createElement("header")
  const title = document.createElement("h2")
  title.textContent = sample.title
  const note = document.createElement("p")
  note.textContent = sample.note
  head.append(title, note)
  shell.append(head)

  const stage = document.createElement("div")
  stage.className = "stage"

  const panel = document.createElement("div")
  panel.className = "svg-block"
  panel.innerHTML = result ? result.html : `<pre>${"sanitize failed"}</pre>`
  stage.append(panel)

  const dark = document.createElement("div")
  dark.className = "svg-block dark"
  dark.innerHTML = result ? result.html : ""
  stage.append(dark)

  shell.append(stage)
  container.append(shell)
  return result
}

const root = document.getElementById("samples")!
for (const sample of samples) mount(sample, root)

const hostile = sanitizeSvg(samples[4].svg)!
checks.push(["hostile: no <script>", !/<script/i.test(hostile.html)])
checks.push(["hostile: no on* handler", !/\son[a-z]+=/i.test(hostile.html)])
checks.push(["hostile: no remote image", !hostile.html.includes("example.com")])
checks.push(["hostile: no javascript:", !hostile.html.includes("javascript:")])
checks.push(["hostile: shape kept", hostile.html.includes("<rect")])

const warm = sanitizeSvg(samples[2].svg)!
const cool = sanitizeSvg(samples[3].svg)!
const warmId = /id="([^"]+)"/.exec(warm.html)![1]
const coolId = /id="([^"]+)"/.exec(cool.html)![1]
checks.push(["ids: prefixes differ", warmId !== coolId])
checks.push(["ids: refs rewritten", warm.html.includes(`url(#${warmId})`) && cool.html.includes(`url(#${coolId})`)])

checks.push(["junk rejected", sanitizeSvg("hello") === undefined])
checks.push(["title read", sanitizeSvg(samples[0].svg)?.title === "Build pipeline"])

const summary = document.getElementById("checks")!
for (const [label, ok] of checks) {
  const item = document.createElement("li")
  item.className = ok ? "ok" : "fail"
  item.textContent = `${ok ? "PASS" : "FAIL"} — ${label}`
  summary.append(item)
}
document.title = checks.every(([, ok]) => ok) ? "SVG block preview — all checks pass" : "SVG block preview — FAILURES"
