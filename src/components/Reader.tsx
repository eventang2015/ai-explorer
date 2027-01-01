import { useEffect } from 'react'
export default function Reader() {
  useEffect(() => {
    void import('../lib/reader')
  }, [])
  return null
}
