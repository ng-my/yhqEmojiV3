<template>
  <div class="yhq-emoji-new-wrap">
    <div ref="editorRef" :style="editorStyle"></div>
    <div class="face-entry" @click="openFacePanel" :style="faceStyle"></div>
    <div class="expression" v-show="faceFlag" :style="faceListStyle">
      <div class="face-list">
        <div class="qq_cont">
          <ul class="qq-face">
            <li class="face-item" v-for="(item, index) in imgAll" :key="index" @mousedown.prevent @click="addFace(item, index)">
              <img :src="item" alt="">
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import Quill from 'quill'
import myData from './data'
import 'quill/dist/quill.snow.css'

// ===================== Props =====================
const props = defineProps({
  modelValue: {
    type: [Object, String],
    default: ''
  },
  yhqOptions: {
    type: [Object, String],
    default: () => ({})
  },
  yhqContent: {
    type: String,
    default: ''
  },
  yhqStyle: {
    type: [Object, String],
    default: () => ({})
  },
  yhqFaceStyle: {
    type: [Object, String],
    default: () => ({})
  },
  yhqFaceListStyle: {
    type: [Object, String],
    default: () => ({})
  }
})

// ===================== Emits =====================
const emit = defineEmits(['update:modelValue', 'quillTip'])

// ===================== Reactive State =====================
const editorRef = ref(null)
const faceFlag = ref(false)
const content = ref('')
let quillInstance = null
let isUpdatingFromProp = false

// emoji data
const qqCode = myData.qqCode
const symbolCode = myData.symbolCode
const qqImg = myData.qqImg
const symbolImg = myData.symbolImg
const codeAll = [...qqCode, ...symbolCode]
const imgAll = [...qqImg, ...symbolImg]

// ===================== Computed =====================
const editorStyle = computed(() => {
  return Object.assign({ height: '240px' }, props.yhqStyle || {})
})

const faceStyle = computed(() => {
  return Object.assign({}, props.yhqFaceStyle || {})
})

const faceListStyle = computed(() => {
  return Object.assign({}, props.yhqFaceListStyle || {})
})

// ===================== Methods =====================

/** 获取 Quill 编辑器实例 */
function getEditor() {
  return quillInstance
}

/** 获取编辑器 HTML 内容 */
function getEditorContent() {
  if (!quillInstance) return ''
  let html = quillInstance.root.innerHTML
  if (html === '<p><br></p>') {
    html = ''
  }
  return html
}

/** 打开表情面板 */
function openFacePanel() {
  faceFlag.value = true
}

/** 处理粘贴，限制只能粘贴文字和表情 */
function handleCustomMatcher(node, Delta) {
  let ops = []
  const imgArr = [...qqImg, ...symbolImg]
  Delta.ops.forEach(op => {
    if ((op.insert && typeof op.insert === 'string') ||
        (op.insert && op.insert.image && imgArr.includes(op.insert.image))) {
      ops.push({ insert: op.insert })
    } else {
      let message = '只能粘贴文字和表情'
      if (op.insert && op.insert.image) {
        message = '不能粘贴图片'
      }
      if (op.insert && typeof op.insert === 'object' && op.insert.YhqInlineBlot !== undefined) {
        message = '不能粘贴插入的变量'
      }
      emit('quillTip', message)
    }
  })
  Delta.ops = ops
  return Delta
}

/** 向编辑器插入表情图片 */
function addFace(item, indexNo) {
  if (!quillInstance) return
  const type = indexNo >= qqCode.length ? 1 : 2
  const range = quillInstance.getSelection(true)
  if (!range) return
  const index = range.index
  if (type === 1) {
    quillInstance.insertEmbed(index, 'image', item, 'symbolImg')
  } else {
    quillInstance.insertEmbed(index, 'image', item, 'qqImg')
  }
  quillInstance.setSelection(index + 1)
  faceFlag.value = false
}

/** 编码：将 HTML 中的表情图片转换为文本代码（如 [微笑]） */
function encoding(contentVal) {
  if (!contentVal) {
    contentVal = getEditorContent()
  }
  let arr = contentVal.split('</p><p>')
  const newarr = arr.map((item) => {
    item = item.replace(/(<p>|<\/p>|<br>|<\/br>)?/g, '')
    item = imgReplaceToCode(item)
    item = deleteRedundantSpan(item)
    return item
  })
  const str = newarr.join('\n').replace(/&nbsp;/g, '\t').trim()
  return str
}

/** 递归替换 img 标签为文本代码 */
function imgReplaceToCode(item) {
  if (!(item.includes(myData.base64Str) && item.includes('<img src='))) {
    return item
  }
  const startIndex = item.indexOf('<img src=')
  const endIndex = item.indexOf('>', startIndex + 1)
  let str = item.substring(startIndex + 10, endIndex - 1)
  let index = qqImg.indexOf(str)
  if (index === -1) {
    index = symbolImg.indexOf(str)
    str = '<img src="' + str + '">'
    item = item.replace(str, symbolCode[index])
  } else {
    str = '<img src="' + str + '">'
    item = item.replace(str, qqCode[index])
  }
  return imgReplaceToCode(item)
}

/** 去除多余的自定义 blot 的 span 标签 */
function deleteRedundantSpan(item) {
  if (item.includes('<yhqblot data-blot="YhqInlineBlot" data-type=') && item.includes('<span contenteditable="false">')) {
    item = item.replace('<span contenteditable="false">', '')
    item = item.replace('</span>﻿</yhqblot>', '﻿</yhqblot>')
    return deleteRedundantSpan(item)
  } else {
    return item
  }
}

/** 解码：将文本代码转换为 HTML（如 [微笑] → img 标签） */
function deCoding(item) {
  if (item === undefined || item === null || item.length === 0) {
    item = ''
  }
  item = item.split('\u000a')
  for (let i = 0; i < item.length; i++) {
    item[i] = '<p>' + item[i] + '</p>'
    if (item[i] === '<p></p>') {
      item[i] = '<p><br></p>'
    }
  }
  let contentVal = item.join('')
  contentVal = symbolCodeReplaceToImg(contentVal)
  contentVal = qqCodeReplaceToImg(contentVal)
  return contentVal
}

/** 符号表情替换成图片 */
function symbolCodeReplaceToImg(contentVal) {
  symbolCode.forEach((value, index) => {
    const num = contentVal.indexOf(value)
    if (num > -1) {
      const regExp = new RegExp(value, 'g')
      const src = symbolImg[index]
      contentVal = contentVal.replace(regExp, `<img src="${src}">`)
    }
  })
  return contentVal
}

/** QQ 表情替换成图片 */
function qqCodeReplaceToImg(contentVal) {
  if (!(contentVal.includes('[') && contentVal.includes(']'))) {
    return contentVal
  }
  qqCode.forEach((value, index) => {
    const num = contentVal.indexOf(value)
    if (num > -1) {
      const qqName = value.replace('[', '').replace(']', '')
      const regExp = new RegExp(`\\[${qqName}\\]`, 'g')
      const src = qqImg[index]
      contentVal = contentVal.replace(regExp, `<img src="${src}">`)
    }
  })
  return contentVal
}

/** 注册自定义 Blot（YhqInlineBlot） */
function registerNewBlot() {
  const blots = Quill.import('blots/embed')
  class YhqInlineBlot extends blots {
    static create(value) {
      const node = super.create(value)
      node.dataset.blot = 'YhqInlineBlot'
      node.dataset.type = value.type
      node.style = value.style
      node.className = value.className
      node.contentEditable = false
      node.innerHTML = value.title
      return node
    }

    static value(node) {
      return node.innerHTML
    }
  }
  YhqInlineBlot.blotName = 'YhqInlineBlot'
  YhqInlineBlot.tagName = 'yhqblot'
  Quill.register(YhqInlineBlot, true)
}

/** 向编辑区域插入自定义 blot */
function insertBlot(contentVal) {
  if (!quillInstance) return
  const defaultContent = {
    title: '',
    style: 'color: #0f6aff;display: inline-block;',
    className: 'yhq-emoji-blot',
    type: ''
  }
  if (!contentVal || !contentVal.title || !contentVal.type) {
    console.warn('请填写 title 和 type')
    return
  }
  const range = quillInstance.getSelection(true)
  const index = range ? range.index : quillInstance.getLength() - 1
  quillInstance.insertEmbed(index, 'YhqInlineBlot', Object.assign({}, defaultContent, contentVal))
  nextTick(() => {
    quillInstance.setSelection(index + 1)
  })
}

/** 把 content 里含有 YhqInlineBlot 的 yhqblot 标签替换成定义的 type 字段 */
function blotContentReplace(contentVal) {
  if (contentVal === undefined) {
    contentVal = encoding(content.value)
  }
  let indexStart = contentVal.indexOf('<yhqblot data-blot="YhqInlineBlot" data-type=')
  if (indexStart === -1) {
    return contentVal
  } else {
    let indexEnd = contentVal.indexOf('﻿</yhqblot>', indexStart + 1)
    let yhqInlineBlot = contentVal.substring(indexStart, indexEnd + 11)
    let indexEnd_1 = contentVal.indexOf('" class=', indexStart + 1)
    let str = contentVal.substring(indexStart + 46, indexEnd_1)
    contentVal = contentVal.replace(yhqInlineBlot, str)
    return blotContentReplace(contentVal)
  }
}

// ===================== Lifecycle =====================

onMounted(() => {
  // 先注册自定义 Blot
  registerNewBlot()

  // 构建编辑器配置
  const defaultOptions = {
    placeholder: '请输入内容',
    modules: {
      clipboard: {
        matchers: [[Node.ELEMENT_NODE, handleCustomMatcher]]
      },
      toolbar: false
    }
  }
  const editorOptions = Object.assign(defaultOptions, props.yhqOptions || {})

  // 创建 Quill 实例
  quillInstance = new Quill(editorRef.value, editorOptions)

  // 初始化内容
  let initialHtml = ''
  if (props.yhqContent) {
    initialHtml = props.yhqContent
  } else {
    initialHtml = deCoding(props.modelValue)
  }
  content.value = initialHtml

  if (initialHtml.includes('data-blot="YhqInlineBlot"')) {
    nextTick(() => {
      quillInstance.root.innerHTML = initialHtml
    })
  } else {
    quillInstance.root.innerHTML = initialHtml
  }

  // 监听文本变化 → 编码后发射 v-model 更新
  quillInstance.on('text-change', () => {
    if (isUpdatingFromProp) return
    const html = getEditorContent()
    content.value = html
    const encoded = encoding(html)
    emit('update:modelValue', encoded)
  })

  // 监听聚焦 → 关闭表情面板
  quillInstance.on('selection-change', (range) => {
    if (range) {
      faceFlag.value = false
    }
  })
})

onUnmounted(() => {
  if (quillInstance) {
    quillInstance = null
  }
})

// ===================== Watch modelValue =====================
watch(() => props.modelValue, (newVal) => {
  if (!quillInstance) return
  if (isUpdatingFromProp) return

  // 将当前编辑器内容编码，与外部传入的值对比
  // 相同时说明是编辑器自身触发的更新，跳过避免重置光标
  const currentEncoded = encoding(getEditorContent())
  if (currentEncoded === newVal) return

  isUpdatingFromProp = true
  const decoded = deCoding(newVal || '')
  content.value = decoded
  quillInstance.root.innerHTML = decoded
  nextTick(() => {
    isUpdatingFromProp = false
  })
})

// watch yhqContent
watch(() => props.yhqContent, (newVal) => {
  if (!quillInstance) return
  if (isUpdatingFromProp) return

  // 将当前编辑器 HTML 与外部传入值对比
  // 相同时跳过，避免重置光标
  const currentHtml = getEditorContent()
  if (currentHtml === newVal) return

  isUpdatingFromProp = true
  content.value = newVal || ''
  quillInstance.root.innerHTML = newVal || ''
  nextTick(() => {
    isUpdatingFromProp = false
  })
})

// ===================== Expose =====================
defineExpose({
  encoding,
  deCoding,
  insertBlot,
  blotContentReplace,
  getEditor,
  getEditorContent,
  addFace
})
</script>

<style>
* {
  box-sizing: border-box;
}
ul, li, p, a {
  list-style: none;
  margin: 0;
  padding: 0;
}
.face-entry {
  margin-top: 5px;
  width: 25px;
  height: 25px;
  cursor: pointer;
  background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAACXBIWXMAAAsTAAALEwEAmpwYAAAFIGlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNS42LWMxNDAgNzkuMTYwNDUxLCAyMDE3LzA1LzA2LTAxOjA4OjIxICAgICAgICAiPiA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPiA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtbG5zOmRjPSJodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLyIgeG1sbnM6cGhvdG9zaG9wPSJodHRwOi8vbnMuYWRvYmUuY29tL3Bob3Rvc2hvcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RFdnQ9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZUV2ZW50IyIgeG1wOkNyZWF0b3JUb29sPSJBZG9iZSBQaG90b3Nob3AgQ0MgMjAxOCAoTWFjaW50b3NoKSIgeG1wOkNyZWF0ZURhdGU9IjIwMTktMDQtMjRUMTc6MzA6MzArMDg6MDAiIHhtcDpNb2RpZnlEYXRlPSIyMDE5LTA0LTI3VDE3OjQ0OjM3KzA4OjAwIiB4bXA6TWV0YWRhdGFEYXRlPSIyMDE5LTA0LTI3VDE3OjQ0OjM3KzA4OjAwIiBkYzpmb3JtYXQ9ImltYWdlL3BuZyIgcGhvdG9zaG9wOkNvbG9yTW9kZT0iMyIgcGhvdG9zaG9wOklDQ1Byb2ZpbGU9InNSR0IgSUVDNjE5NjYtMi4xIiB4bXBNTTpJbnN0YW5jZUlEPSJ4bXAuaWlkOmEzMmQ1YjE2LWNkZjUtNDk5My1iMDc2LTg5NDIwMzBjMjIyMiIgeG1wTU06RG9jdW1lbnRJRD0ieG1wLmRpZDphMzJkNWIxNi1jZGY1LTQ5OTMtYjA3Ni04OTQyMDMwYzIyMjIiIHhtcE1NOk9yaWdpbmFsRG9jdW1lbnRJRD0ieG1wLmRpZDphMzJkNWIxNi1jZGY1LTQ5OTMtYjA3Ni04OTQyMDMwYzIyMjIiPiA8eG1wTU06SGlzdG9yeT4gPHJkZjpTZXE+IDxyZGY6bGkgc3RFdnQ6YWN0aW9uPSJjcmVhdGVkIiBzdEV2dDppbnN0YW5jZUlEPSJ4bXAuaWlkOmEzMmQ1YjE2LWNkZjUtNDk5My1iMDc2LTg5NDIwMzBjMjIyMiIgc3RFdnQ6d2hlbj0iMjAxOS0wNC0yNFQxNzozMDozMCswODowMCIgc3RFdnQ6c29mdHdhcmVBZ2VudD0iQWRvYmUgUGhvdG9zaG9wIENDIDIwMTggKE1hY2ludG9zaCkiLz4gPC9yZGY6U2VxPiA8L3htcE1NOkhpc3Rvcnk+IDwvcmRmOkRlc2NyaXB0aW9uPiA8L3JkZjpSREY+IDwveDp4bXBtZXRhPiA8P3hwYWNrZXQgZW5kPSJyIj8+GUGtVwAAAkZJREFUSIm11j1onVUcx/HPNZKAEBxcfEEQRBShU9SYQCAUOhqTxqTEwamo2RzNXxC6/Okg6ObSJR1Cmwgam4BL2iyaUloEJVIhg/gSV1/Q4YLE4Tk3PPfm3twg5g8PPM95+f7OOf+X8zQODg6cpj1wqnQ8eFxnZg5iujxjeBxN/Iyv8SnWI6LZi9FzB5k5g128hW2cwzAewSul7W3sZub5XpxGpw8ycwCJKSxGxHbvPZKZk/gYnyMi4p9+O0i8jNF+cBVxGy9htMxtszaBzHwNr2IqIv7oB6+J/NmaVxiHdnhExaF7WIiIL08K71jgOK7j6Zbj6zuYw/f/FQ4R8RXuY77VVheYxmrHinYyc7nPqpczc6fWtFpYRwRexK0ujH7J2Oj4vokXWh/1RHsUP9ZHRsRYH7iIeKOj6Sc81k2giSE0M7OJv3DSQtXAUEQ81NlRF/gVT6ictIcLEfHtSeiZeUYVPfBkYaH9fL/BRHnfUIuEE9gsvijvZ3G3m8BnNehHeDMzn+lHLmMW8UFpmi+sIwJreDYzxyNiH+9h8ziR0repqkH7mTmG5woLHcUuM+dwCWMR8Xtmvo4PcQXX8F0Z+jwWcBHvRMRKZj6M23g/Ig4F2mK8dGxgPTOHI2JFFdMDWMHf+A1XVRE2UuDDWMeNOpzuF86Sygd3MrNVrt8tT7djmlSV660yt82O3Ae1ibO4jB9U6b+lSqJBVShOqBz6FJYi4pNunJ4CRWRQVQRnMKLKE/gF91RX5tpxV+axAv+Hnfpfxb9DlNE9K+wyIgAAAABJRU5ErkJggg==') no-repeat;
}
.expression {
  border: 1px solid #dedede;
}
.exp_hd {
  padding: 8px 20px 0;
  overflow: hidden;
  background-color: #f2f2f2;
  display: flex;
}
.exp_hd_item {
  color: #333;
  padding: 5px;
  font-size: 14px;
}
.exp_hd_item.active {
  background-color: #fff;
}
.exp_hd_item a {
  color: #333;
  text-decoration: none;
}
.qq-face, .symbol-face {
  background-color: #fff;
  max-height: 203px;
  overflow: auto;
}
.face-list .face-item {
  width: 25px;
  height: 25px;
  border-bottom: 1px solid #f0f0f0;
  border-right: 1px solid #f0f0f0;
  cursor: pointer;
  margin: 2px;
  float: left;
}
.face-item img {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
