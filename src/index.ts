import { Plugin } from "@opencode/plugin"

/**
 * Server part. It exists mainly to own the plugin id and to make the package
 * a normal plugin package; the visible work happens in `./gui-experimental`.
 */
export default Plugin.define({
  id: "svg-block",
  setup() {},
})
