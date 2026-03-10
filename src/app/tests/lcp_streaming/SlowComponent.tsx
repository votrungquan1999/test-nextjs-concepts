import { fetchSlowData } from './slow-data'

export default async function SlowComponent() {
  const data = await fetchSlowData()

  return (
    <div className='mt-6 p-4 bg-green-50 border border-green-200 rounded-lg'>
      <h3 className='text-lg font-semibold text-green-800'>✅ {data.message}</h3>
      <p className='text-sm text-green-600 mt-1'>Loaded at: {data.timestamp}</p>
    </div>
  )
}
