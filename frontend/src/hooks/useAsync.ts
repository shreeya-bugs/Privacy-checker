import { useCallback, useEffect, useState } from 'react'
import { errMsg } from '../services/api'
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(() => { setLoading(true); setError(''); return fn().then(setData).catch(e => setError(errMsg(e))).finally(() => setLoading(false)) }, deps)
  useEffect(() => { reload() }, [reload])
  return { data, setData, error, loading, reload }
}
