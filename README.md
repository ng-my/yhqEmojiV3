# yhqemoji-v3 v4.0.0

> Vue 3 富文本表情选择器插件

可在富文本编辑器中选择 Emoji 表情，类似微信那样：
- 可以获取原生 HTML 代码和可直接在微信中显示的表情代码
- 可以将微信表情代码转换成原生 HTML 代码
- 基于 Quill 1.x 富文本编辑器

---

## 版本说明

| 版本 | Vue 版本 | 构建工具 |
|------|---------|---------|
| v4.x | Vue 3 | Vite |
| v3.x | Vue 2 | Webpack 3 |

---

## Install

```bash
npm install yhqemoji-v3 --save
```

### 依赖

```json
{
  "quill": "^1.3.7"
}
```

---

## 使用方式

### main.js 中注册

```js
import { createApp } from 'vue'
import yhqemojiV3 from 'yhqemoji-v3'
import 'yhqemoji-v3/dist/style.css'

const app = createApp(App)
app.use(yhqemojiV3)
// app.config.globalProperties.$emoji = yhqemojiV3 
app.mount('#app')
```

### Vue 组件中使用

```vue
<template>
  <div class="demo-wrap">
     <yhqemojiV3
      ref="editorRef"
      v-model="content"
      :yhq-style="{ height: '300px' }"
      @quillTip="onTip"
    />
    <button @click="getContent">获取编码内容</button>
    <div><label>content</label>{{ content }}</div>
    <div><label>contentVal</label>{{ contentVal }}</div>
    <div><label>editor.encoding()：</label>{{ encodingVal }}</div>
    <div><label>editor.deCodingVal()：</label>{{ deCodingVal }}</div>
    <div><label>editor.deCodingValue()：</label>{{ deCodingValue }}</div>
    <div><label>editor.getEditorContent()：</label>{{ editorContentVal }}</div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { deCoding } from 'yhqemoji-v3'

const content = ref('')
const editorRef = ref(null)
const contentVal = ref('')
const encodingVal = ref('')
const deCodingVal = ref('')
const deCodingValue = ref('')
const editorContentVal = ref('')

function onTip(msg) {
  console.log('提示：', msg)
}

function getContent() {
  // 方式1：通过 v-model 获取编码后的文本
  contentVal.value = content.value

  // 方式2：调用 expose 方法
  const editor = editorRef.value
  encodingVal.value = editor.encoding()
  deCodingVal.value = editor.deCoding(encodingVal.value)
  deCodingValue.value = deCoding(encodingVal.value)
  editorContentVal.value = editor.getEditorContent()
}
</script>

<style scoped lang="scss">
.demo-wrap{
  height: 100vh;
  width: 100%;
  background: #fff;
  padding: 15px;
}
</style>
```

---

## Props

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| modelValue | Object/String | `''` | v-model 双向绑定（推荐） |
| yhqContent | String | `''` | 编辑器内容（不鼓励使用，推荐 v-model） |
| yhqOptions | Object/String | `{placeholder: '请输入内容', modules: { toolbar: false }}` | Quill 编辑器配置项 |
| yhqStyle | Object/String | `{ height: '240px' }` | 编辑器容器样式 |
| yhqFaceStyle | Object/String | `{}` | 表情入口按钮样式 |
| yhqFaceListStyle | Object/String | `{}` | 表情列表面板样式 |

---

## Events

| Event | 说明 |
|-------|------|
| update:modelValue | v-model 更新事件，返回编码后的文本 |
| quillTip | 粘贴图片/变量等时的错误提示回调 |

---

## Methods（通过 ref 调用）

### `encoding(content?)`
将富文本 HTML 转换为微信数据格式。

```js
// 不传参数：自动获取编辑器内容转换
const result = textEdit.value.encoding()

// 传参数：转换指定内容
const result = textEdit.value.encoding('<p>你好[微笑]</p>')
```

### `deCoding(content)`
将微信数据格式转换为 HTML。

```js
const html = textEdit.value.deCoding('你好[微笑]')
// 返回: '<p>你好<img src="..."></p>'
```

### `insertBlot(blot)`
插入自定义变量标签。

```js
textEdit.value.insertBlot({
  title: '${用户名}',
  type: 'userName',
  style: 'color: #0f6aff;display: inline-block;',
  className: 'yhq-emoji-blot'
})
// title 和 type 不能为空
```

### `blotContentReplace(content?)`
将内容中的 YhqInlineBlot 标签替换成定义的 type 字段。

```js
const result = textEdit.value.blotContentReplace()
// 或传入自定义内容
const result = textEdit.value.blotContentReplace('<yhqblot ...>...</yhqblot>')
```

---

## Author

杨宏庆 <365398920@qq.com>
