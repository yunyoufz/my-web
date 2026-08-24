import sanitizeHtml from 'sanitize-html'

// 富文本白名单清洗：marked/WangEditor 输出经此过滤后再入 v-html，防存储型 XSS
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'blockquote',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li',
    'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'code', 'pre', 'span', 'div', 'figure', 'figcaption', 'video', 'source'
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
    video: ['src', 'controls', 'poster'],
    source: ['src', 'type'],
    span: ['style'],
    div: ['style']
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  // 禁止 javascript: 等危险协议
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, rel: 'noopener noreferrer' }
    })
  }
}

export function cleanRichText(html: string): string {
  return sanitizeHtml(html || '', OPTIONS)
}
