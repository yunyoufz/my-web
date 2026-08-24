import type { CompanyInfo } from '~/types'

// 企业信息全站共享请求：统一 key 与 handler，避免同 key 不同 handler 的 NUXT_E3004 警告
export function useCompany() {
  return useAsyncData<CompanyInfo>('company', () => $fetch<CompanyInfo>('/api/company'))
}
