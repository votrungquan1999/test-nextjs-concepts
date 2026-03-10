import Link from 'next/link'

export default function LcpStreamingIndex() {
  return (
    <div className='min-h-screen flex flex-col items-center justify-center bg-gray-50'>
      <div className='max-w-xl text-center'>
        <h1 className='text-3xl font-bold mb-2'>LCP &amp; Suspense Placement</h1>
        <p className='text-gray-600 mb-8'>
          Both pages render the exact same SlowComponent (~2s fetch). The only difference is where the Suspense boundary
          is placed.
        </p>

        <div className='flex flex-col gap-4 items-center'>
          <Link
            href='/tests/lcp_streaming/page_level_suspense'
            className='text-red-600 hover:text-red-700 underline font-medium'
          >
            ❌ Page-level Suspense (Bad LCP)
          </Link>

          <Link
            href='/tests/lcp_streaming/component_level_suspense'
            className='text-green-600 hover:text-green-700 underline font-medium'
          >
            ✅ Component-level Suspense (Good LCP)
          </Link>
        </div>
      </div>
    </div>
  )
}
