// 富文本"全放开"清洗：保留 WangEditor/用户设置的任意标签、属性、class、data-*、style、input、
// table、code 等结构，让编辑器导出的 HTML 100% 完整保留（含待办清单、代码语言、居中、表格等）。
// 仅堵死真正的 XSS 执行入口：
//   1) 移除可执行的标签：script / style / iframe / object / embed / link / meta / base / form 等
//   2) 剥离所有 on* 事件属性（onclick/onerror/...）
//   3) 剥离 href="javascript:..." 危险协议
//   4) style 内禁止 expression()/url()/javascript:/@import 等危险函数调用
// 适用于"仅管理员后台编辑"场景：样式/结构不丢，脚本执行被拦。
const EXECUTABLE_TAG_RE =
  /<\s*(script|style|iframe|object|embed|link|meta|base|form|frameset|frame|noscript|button|textarea|select|option)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>|<\s*(script|style|iframe|object|embed|link|meta|base|form|frameset|frame|noscript|button|textarea|select|option)\b[^>]*\/?>/gi
const ON_ATTR_RE = /\s+on[a-z]+\s*=\s*"[^"]*"|\s+on[a-z]+\s*=\s*'[^']*'|\s+on[a-z]+\s*=\s*[^\s>]+/gi
const JS_HREF_RE = /\s+href\s*=\s*("|')\s*javascript:[^"']*\1/gi
const STYLE_RE = /style\s*=\s*"([^"]*)"/gi

export function cleanRichText(html: string): string {
  let out = html || ''
  out = out.replace(EXECUTABLE_TAG_RE, '')
  out = out.replace(ON_ATTR_RE, '')
  out = out.replace(JS_HREF_RE, '')
  out = out.replace(STYLE_RE, (m, v: string) => {
    if (/expression\s*\(|url\s*\(|javascript:|@import/i.test(v)) return ''
    return m
  })
  // 上传的视频在展示页需要「加载即自动播放」：浏览器规定 autoplay 必须 muted，
  // 否则会被拦截，因此这里统一注入 autoplay + muted + playsinline（iOS Safari 要求）。
  out = out.replace(/<video\b([^>]*?)(?:\s*\/\s*)?>/gi, (m, attrs = '') => {
    let a = String(attrs)
    if (!/\sautoplay\b/i.test(a)) a += ' autoplay'
    if (!/\smuted\b/i.test(a)) a += ' muted'
    if (!/\splaysinline\b/i.test(a)) a += ' playsinline'
    return `<video${a}>`
  })
  return out
}
