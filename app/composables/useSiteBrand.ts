// 统一品牌名：中英文均读后台 company。中文读 name；英文优先读 name_en，库空则回退中文 name（不写死任何企业名）。
import { computed } from 'vue'
import { useCompany } from '~/composables/useCompany'

// useSiteI18n 是 Nuxt 自动导入的 composable（app/composables/useSiteI18n.ts），无需手动 import
export function useSiteBrand() {
  const { locale } = useSiteI18n()
  const { data: company } = useCompany()
  return computed(() => {
    if (locale.value === 'en') return (company.value?.nameEn as string) || company.value?.name || ''
    return company.value?.name || ''
  })
}
