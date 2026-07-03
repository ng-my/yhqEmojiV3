import yhqemojiV3 from './App.vue'
import { encoding, deCoding, blotContentReplace } from './utils'

const install = function (app, opts = {}) {
  app.component(yhqemojiV3.name || 'yhqemojiV3', yhqemojiV3)
}

// 支持使用标签的方式引入
if (typeof window !== 'undefined' && window.Vue) {
  install(window.Vue)
}

const plugin = {
  install,
  yhqemojiV3
}

export { yhqemojiV3, encoding, deCoding, blotContentReplace }
export default plugin
