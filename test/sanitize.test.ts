import { describe, expect, it } from "vitest"
import { sanitizeSvg } from "../src/sanitize"

const simple = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
  <rect x="1" y="1" width="8" height="8" fill="currentColor" />
</svg>`

describe("sanitizeSvg", () => {
  it("renders ordinary SVG and keeps the namespace", () => {
    const result = sanitizeSvg(simple)
    expect(result).toBeDefined()
    expect(result!.html).toContain("<svg")
    expect(result!.html).toContain("viewBox=\"0 0 10 10\"")
    expect(result!.html).toContain("currentColor")
    expect(result!.html).toContain('xmlns="http://www.w3.org/2000/svg"')
  })

  it("rejects text that is not an SVG document", () => {
    expect(sanitizeSvg("")).toBeUndefined()
    expect(sanitizeSvg("just some text")).toBeUndefined()
    expect(sanitizeSvg("<html><body>hi</body></html>")).toBeUndefined()
    expect(sanitizeSvg("<svg><rect></svg>")).toBeUndefined()
    expect(sanitizeSvg('<div><svg xmlns="http://www.w3.org/2000/svg"/></div>')).toBeUndefined()
  })

  it("drops scripts and event handler attributes", () => {
    const result = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">
      <script>alert(1)</script>
      <rect width="10" height="10" onload="alert(1)" onclick="alert(2)" />
    </svg>`)
    expect(result).toBeDefined()
    expect(result!.html).not.toMatch(/<script/i)
    expect(result!.html).not.toMatch(/onload/i)
    expect(result!.html).not.toMatch(/onclick/i)
    expect(result!.html).not.toContain("alert(1)")
  })

  it("drops foreignObject and embedded documents", () => {
    const result = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">
      <foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml">hi</div></foreignObject>
      <iframe src="https://example.com" />
    </svg>`)
    expect(result).toBeDefined()
    expect(result!.html).not.toMatch(/foreignObject/i)
    expect(result!.html).not.toMatch(/<iframe/i)
  })

  it("keeps fragment references and removes remote ones", () => {
    const result = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">
      <rect id="shape" width="4" height="4" />
      <image href="https://example.com/tracker.png" width="10" height="10" />
      <use href="#shape" />
      <a href="javascript:alert(1)"><rect width="4" height="4" /></a>
    </svg>`)
    expect(result).toBeDefined()
    expect(result!.html).not.toContain("example.com")
    expect(result!.html).not.toContain("javascript:")
    expect(result!.html).toMatch(/href="#s[^"]+-shape"/)
  })

  it("keeps <use> and SMIL animation on safe attributes", () => {
    const result = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">
      <defs><symbol id="dot"><circle r="2" /></symbol></defs>
      <use href="#dot" />
      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1s" />
      <animate attributeName="opacity" values="0;1" dur="1s" />
    </svg>`)
    expect(result).toBeDefined()
    expect(result!.html).toMatch(/<use[^>]+href="#s[^"]+-dot"/)
    expect(result!.html).toContain("animateTransform")
    expect(result!.html).toContain('from="0"')
    expect(result!.html).toContain('to="360"')
    expect(result!.html).toContain('attributeName="opacity"')
  })

  it("namespaces ids so blocks cannot collide", () => {
    const one = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="paint"><stop offset="0" /></linearGradient></defs>
      <rect width="10" height="10" fill="url(#paint)" />
    </svg>`)
    const two = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="paint"><stop offset="1" /></linearGradient></defs>
      <rect width="10" height="10" fill="url(#paint)" />
    </svg>`)
    expect(one).toBeDefined()
    expect(two).toBeDefined()

    const idOne = /id="(s[^"]+-paint)"/.exec(one!.html)?.[1]
    const idTwo = /id="(s[^"]+-paint)"/.exec(two!.html)?.[1]
    expect(idOne).toBeDefined()
    expect(idTwo).toBeDefined()
    expect(idOne).not.toBe(idTwo)
    expect(one!.html).toContain(`url(#${idOne})`)
    expect(two!.html).toContain(`url(#${idTwo})`)
  })

  it("keeps style, but not imports or remote urls", () => {
    const result = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">
      <style>
        @import url("https://example.com/x.css");
        .a { fill: currentColor; background: url(https://example.com/y.png); }
      </style>
      <rect class="a" width="10" height="10" style="stroke: red; background: url(https://example.com/z.png)" />
    </svg>`)
    expect(result).toBeDefined()
    expect(result!.html).toContain("currentColor")
    expect(result!.html).not.toContain("@import")
    expect(result!.html).not.toContain("example.com")
    expect(result!.html).toContain("stroke: red")
  })

  it("removes SMIL that retargets href", () => {
    const result = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">
      <rect width="10" height="10">
        <set attributeName="href" to="javascript:alert(1)" />
      </rect>
    </svg>`)
    expect(result).toBeDefined()
    expect(result!.html).not.toMatch(/<set/i)
  })

  it("reports the title for accessibility", () => {
    const result = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">
      <title>Flow chart</title>
      <rect width="10" height="10" />
    </svg>`)
    expect(result?.title).toBe("Flow chart")
  })

  it("accepts every block in examples/demo.md", async () => {
    const { readFile } = await import("node:fs/promises")
    const { resolve } = await import("node:path")
    const demo = await readFile(resolve(process.cwd(), "examples/demo.md"), "utf8")
    const blocks = [...demo.matchAll(/```svg\n([\s\S]*?)```/g)].map((match) => match[1])
    expect(blocks.length).toBeGreaterThanOrEqual(3)
    for (const block of blocks) {
      const result = sanitizeSvg(block)
      expect(result, block.slice(0, 40)).toBeDefined()
      expect(result!.html).toContain("<svg")
    }
  })
})
