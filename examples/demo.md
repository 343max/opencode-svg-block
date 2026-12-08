# Demo blocks

Paste any block below into a Desktop session (or ask the agent to echo it). Each fenced block should turn into a
drawing; copy still copies the source, and hover reveals **Save SVG**.

## Pipeline

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 150" font-family="Inter, system-ui" font-size="13">
  <title>Build pipeline</title>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" fill="#6b7280" />
    </marker>
  </defs>
  <g fill="none" stroke="currentColor" stroke-width="1.5">
    <rect x="10" y="45" rx="10" width="110" height="56" />
    <rect x="155" y="45" rx="10" width="110" height="56" />
    <rect x="300" y="45" rx="10" width="110" height="56" />
  </g>
  <g fill="currentColor" text-anchor="middle" font-weight="600">
    <text x="65" y="78">Build</text>
    <text x="210" y="78">Test</text>
    <text x="355" y="78">Ship</text>
  </g>
  <g stroke="#6b7280" stroke-width="2" marker-end="url(#arrow)">
    <line x1="122" y1="73" x2="150" y2="73" />
    <line x1="267" y1="73" x2="295" y2="73" />
  </g>
</svg>
```

## Gauge with a gradient

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 130">
  <title>CPU load</title>
  <defs>
    <linearGradient id="arc" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#22c55e" />
      <stop offset="0.6" stop-color="#f59e0b" />
      <stop offset="1" stop-color="#ef4444" />
    </linearGradient>
  </defs>
  <path d="M20 110A90 90 0 0 1 200 110" fill="none" stroke="#e5e7eb" stroke-width="14" stroke-linecap="round" />
  <path d="M20 110A90 90 0 0 1 156 33" fill="none" stroke="url(#arc)" stroke-width="14" stroke-linecap="round" />
  <text x="110" y="100" text-anchor="middle" font-family="Inter, system-ui" font-size="28" font-weight="700" fill="currentColor">
    72%
  </text>
  <text x="110" y="120" text-anchor="middle" font-family="Inter, system-ui" font-size="12" fill="currentColor" opacity="0.6">
    CPU load
  </text>
</svg>
```

## State machine (ids, defs and `use`)

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 120" font-family="Inter, system-ui" font-size="12">
  <title>Job lifecycle</title>
  <defs>
    <marker id="head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0L10 5L0 10z" fill="currentColor" />
    </marker>
    <circle id="state" r="26" fill="none" stroke="currentColor" stroke-width="1.5" />
  </defs>
  <g>
    <use href="#state" x="50" y="60" />
    <use href="#state" x="180" y="60" />
    <use href="#state" x="310" y="60" />
  </g>
  <g fill="currentColor" text-anchor="middle">
    <text x="50" y="64">queued</text>
    <text x="180" y="64">running</text>
    <text x="310" y="64">done</text>
  </g>
  <g stroke="currentColor" stroke-width="1.5" marker-end="url(#head)">
    <line x1="78" y1="60" x2="150" y2="60" />
    <line x1="208" y1="60" x2="280" y2="60" />
  </g>
</svg>
```
