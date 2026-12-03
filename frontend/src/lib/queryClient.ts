import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 人力规划数据编辑频繁，给一个较短的 staleTime 避免过度请求，但保留缓存
      staleTime: 1000 * 10,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})
