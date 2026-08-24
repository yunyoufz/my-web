import type { Ref } from 'vue'

// 后台列表客户端分页（SSG/后台数据量小，全量拉取后切片）
export function useAdminPaged<T>(source: Ref<T[] | null | undefined>, pageSize = 10) {
  const page = ref(1)
  const total = computed(() => source.value?.length || 0)
  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
  // 数据减少时收敛页码
  watch(total, () => {
    if (page.value > totalPages.value) page.value = totalPages.value
  })
  const paged = computed(() => (source.value || []).slice((page.value - 1) * pageSize, page.value * pageSize))
  return { page, total, totalPages, paged, pageSize }
}
