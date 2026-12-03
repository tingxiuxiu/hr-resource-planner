import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Person } from '@/types'

/** 预计算搜索干草堆的扁平化人员（与原设计 ALL_PEOPLE 一致）。 */
export interface FlatPerson extends Person {
  _hay: string
}

/** 一次性拉取全量人员，构建 id→Person 映射与可搜索的扁平列表（缓存于 React Query）。 */
export function usePeopleData() {
  const query = useQuery({
    queryKey: ['people-all'],
    queryFn: api.getAllPeople,
    staleTime: 1000 * 60 * 10,
  })

  const { personMap, allFlat } = useMemo(() => {
    const map = new Map<string, Person>()
    const flat: FlatPerson[] = []
    for (const p of query.data ?? []) {
      map.set(p.id, p)
      flat.push({
        ...p,
        _hay: `${p.id} ${p.name} ${p.department_name} ${p.position_name}`.toLowerCase(),
      })
    }
    return { personMap: map, allFlat: flat }
  }, [query.data])

  return { ...query, people: query.data ?? [], personMap, allFlat }
}
