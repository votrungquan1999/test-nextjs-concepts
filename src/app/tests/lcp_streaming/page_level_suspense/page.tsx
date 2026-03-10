import { Suspense } from 'react'
import SlowComponent from '../SlowComponent'

export default function PageLevelSuspensePage() {
  return (
    <div className='min-h-screen bg-gray-50 p-8'>
      <Suspense
        fallback={
          <div className='flex items-center justify-center min-h-screen'>
            <p className='text-xl text-gray-400 animate-pulse'>Loading...</p>
          </div>
        }
      >
        {/* Everything inside Suspense — hero heading is BLOCKED until SlowComponent resolves */}
        <div className='max-w-2xl mx-auto'>
          <span className='inline-block px-3 py-1 text-sm font-medium text-red-700 bg-red-100 rounded-full mb-4'>
            ❌ Bad LCP — Page-level Suspense
          </span>

          <h1 className='text-4xl font-bold text-gray-900 mb-4'>Hero Heading (LCP Element)</h1>

          <p className='text-gray-600 mb-6'>
            This heading is the largest contentful element, but it&apos;s trapped inside a page-level Suspense boundary.
            It won&apos;t appear until the slow data finishes loading (~2 seconds).
          </p>

          <SlowComponent />
        </div>
      </Suspense>
    </div>
  )
}
