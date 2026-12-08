import { CodeBlock, CodeBlockAction, Plugin, Style, type CodeBlockProps } from "@opencode/plugin/gui"
import styles from "./svg.css?inline"
import { sanitizeSvg } from "./sanitize"

/**
 * Fence languages this plugin renders. The host keeps only letters, digits and
 * `_ # + . -` from a fence's info string, so ` ```rendered:svg ` arrives as
 * `renderedsvg`; that spelling is accepted too.
 */
const DEFAULT_LANGUAGES = ["svg", "rendered-svg", "renderedsvg"]

function languagesFrom(options: Readonly<Record<string, unknown>>): readonly string[] {
  const value = options.languages
  if (Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string")) {
    return value as string[]
  }
  return DEFAULT_LANGUAGES
}

function SvgBlock(props: { svg: { html: string; title?: string } }) {
  return <div class="svg-block" role="img" aria-label={props.svg.title} innerHTML={props.svg.html} />
}

function fileName(props: CodeBlockProps, title: string | undefined) {
  const slug = title
    ?.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
  return `${slug || "diagram"}.svg`
}

export default Plugin.define({
  i18n: {
    en: {
      "action.save": "Save SVG",
    },
  },
  setup(ctx) {
    const languages = languagesFrom(ctx.options as Readonly<Record<string, unknown>>)
    ctx.add(Style, styles)

    ctx.add(CodeBlock, {
      languages,
      render: (props) => {
        const svg = sanitizeSvg(props.code)
        return svg ? <SvgBlock svg={svg} /> : undefined
      },
    })

    ctx.add(CodeBlockAction, {
      id: "save",
      languages,
      icon: "download",
      get title() {
        return ctx.t("action.save")
      },
      run: (props) => {
        const svg = sanitizeSvg(props.code)
        const content = svg
          ? `<?xml version="1.0" encoding="UTF-8"?>\n${svg.html}`
          : props.code.trim()
        void ctx.system.save({ name: fileName(props, svg?.title), content })
      },
    })
  },
})
