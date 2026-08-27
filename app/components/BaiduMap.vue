<script setup lang="ts">
import { ref, onMounted } from 'vue'

// 百度地图客户端组件（仅浏览器端加载，SSG 不影响）
// 底图空白根因：GL 版(type=webgl, 全局 BMapGL) 需要 AK 开通「矢量地图(WebGL)」服务，
// 旧 key 仅开通经典版「地图 JS API」，故 GL 版底图瓦片无授权、不返回。
// 默认改用经典版 v=0（全局 BMap，栅格底图），绕开 GL 授权。
// 若日后拿到已开通 WebGL 版的新 key，将 USE_GL 改为 true 即可切回 GL 版。
const props = withDefaults(
  defineProps<{
    address?: string
    city?: string
    ak?: string
    height?: string
    title?: string
  }>(),
  {
    address: '',
    city: '',
    ak: '',
    height: '18rem',
    title: ''
  }
)

const runtimeConfig = useRuntimeConfig()
const USE_GL = false
const NS_NAME = USE_GL ? 'BMapGL' : 'BMap'

const el = ref<HTMLElement | null>(null)
const status = ref<'loading' | 'ok' | 'error'>('loading')
const errMsg = ref('')
let loadPromise: Promise<void> | null = null

function loadScript(ak: string): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'))
  if ((window as any)[NS_NAME]) return Promise.resolve()
  if (loadPromise) return loadPromise
  const cbName = 'bmapInitCb' + Date.now().toString(36)
  loadPromise = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('百度地图加载超时（请检查网络，或 AK 是否有效并已开通地图 JS API 服务）')),
      12000
    )
    ;(window as any)[cbName] = () => {
      clearTimeout(timer)
      resolve()
    }
    const s = document.createElement('script')
    s.type = 'text/javascript'
    const ver = USE_GL ? 'v=1.0&type=webgl' : 'v=3.0'
    s.src = `https://api.map.baidu.com/api?${ver}&ak=${ak}&callback=${cbName}`
    s.onerror = () => {
      clearTimeout(timer)
      reject(new Error('百度地图脚本加载失败（网络错误，或 AK 无效）'))
    }
    document.head.appendChild(s)
  })
  return loadPromise
}

function initMap() {
  const NS = (window as any)[NS_NAME]
  if (!NS) throw new Error(USE_GL ? 'BMapGL 未就绪（AK 未开通 WebGL 版矢量地图服务）' : 'BMap 未就绪（AK 无效或未开通地图 JS API 服务）')
  const map = new NS.Map(el.value!)
  map.centerAndZoom(new NS.Point(120.495, 30.085), 14)
  map.enableScrollWheelZoom(true)
  map.enableDragging()
  map.enableDoubleClickZoom()
  map.enableKeyboard()
  // 控件初始化单独保护：即使失败也保留底图显示，不连累整张地图被隐藏
  try {
    map.addControl(new NS.ScaleControl())
    // 经典版用 NavigationControl（GL 版才叫 ZoomControl）
    map.addControl(USE_GL ? new NS.ZoomControl({ anchor: NS.BMAP_ANCHOR_BOTTOM_LEFT }) : new NS.NavigationControl())
  } catch (e) {
    console.warn('[BaiduMap] control init failed, keep base map', e)
  }

  const geocoder = new NS.Geocoder()
  geocoder.getPoint(
    props.address,
    (point: any) => {
      if (point) {
        map.centerAndZoom(point, 16)
        const marker = new NS.Marker(point)
        map.addOverlay(marker)
        const info = new NS.InfoWindow(props.address, {
          title: props.title
        })
        marker.openInfoWindow(info)
      }
    },
    props.city
  )
}

onMounted(async () => {
  try {
    await loadScript(props.ak || runtimeConfig.public.baiduMapAk)
    if (!(window as any)[NS_NAME]) {
      throw new Error(USE_GL ? 'BMapGL 未就绪（AK 未开通 WebGL 版矢量地图服务）' : 'BMap 未就绪')
    }
    initMap()
    status.value = 'ok'
  } catch (e: any) {
    status.value = 'error'
    errMsg.value = e?.message || String(e)
    console.error('[BaiduMap]', e)
  }
})
</script>

<template>
  <div class="rounded-xl overflow-hidden border border-white/10" :style="{ height }">
    <div v-if="status === 'loading'" class="w-full h-full bg-ink-700 flex items-center justify-center text-muted/60 text-sm">
      地图加载中…
    </div>
    <div v-else-if="status === 'error'" class="w-full h-full bg-ink-700 p-4 text-xs text-red-300/90 leading-relaxed">
      地图加载失败：{{ errMsg }}<br />
      请确认 AK 有效且已开通「地图 JS API」服务，或更换为新的百度地图 AK。
    </div>
    <div v-show="status === 'ok'" ref="el" class="w-full h-full"></div>
  </div>
</template>
