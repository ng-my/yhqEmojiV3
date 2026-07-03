/**
 * yhqemojiV3 工具函数
 * 独立于组件实例，可直接通过 import { deCoding, encoding, blotContentReplace } from 'yhqemoji-v3' 调用
 */
import myData from './data'

const qqCode = myData.qqCode
const symbolCode = myData.symbolCode
const qqImg = myData.qqImg
const symbolImg = myData.symbolImg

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
  if (item.includes('<yhqblot data-blot="YhqInlineBlot" data-type=') &&
      item.includes('<span contenteditable="false">')) {
    item = item.replace('<span contenteditable="false">', '')
    item = item.replace('</span>\uFEFF</yhqblot>', '\uFEFF</yhqblot>')
    return deleteRedundantSpan(item)
  }
  return item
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

/**
 * 编码：将 HTML 中的表情图片转换为文本代码（如 [微笑]）
 * @param {string} contentVal - 编辑器的 HTML 内容
 * @returns {string} 编码后的文本
 */
export function encoding(contentVal) {
  if (!contentVal) return ''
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

/**
 * 解码：将文本代码转换为 HTML（如 [微笑] → img 标签）
 * @param {string} item - 含表情代码的文本
 * @returns {string} 解码后的 HTML
 */
export function deCoding(item) {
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

/**
 * 把 content 里含有 YhqInlineBlot 的 yhqblot 标签替换成定义的 type 字段
 * @param {string} contentVal - 含 yhqblot 标签的 HTML 内容
 * @returns {string} 替换后的文本
 */
export function blotContentReplace(contentVal) {
  let indexStart = contentVal.indexOf('<yhqblot data-blot="YhqInlineBlot" data-type=')
  if (indexStart === -1) {
    return contentVal
  }
  let indexEnd = contentVal.indexOf('\uFEFF</yhqblot>', indexStart + 1)
  let yhqInlineBlot = contentVal.substring(indexStart, indexEnd + 11)
  let indexEnd_1 = contentVal.indexOf('" class=', indexStart + 1)
  let str = contentVal.substring(indexStart + 46, indexEnd_1)
  contentVal = contentVal.replace(yhqInlineBlot, str)
  return blotContentReplace(contentVal)
}
