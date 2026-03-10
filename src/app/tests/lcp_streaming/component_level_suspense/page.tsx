import { Suspense } from 'react'
import SlowComponent from '../SlowComponent'

export default function ComponentLevelSuspensePage() {
  return (
    <div className='min-h-screen bg-gray-50 p-8'>
      <div className='max-w-2xl mx-auto'>
        {/* Hero heading is OUTSIDE Suspense — renders immediately */}
        <span className='inline-block px-3 py-1 text-sm font-medium text-green-700 bg-green-100 rounded-full mb-4'>
          ✅ Good LCP — Component-level Suspense
        </span>

        <h1 className='text-4xl font-bold text-gray-900 mb-4'>Hero Heading (LCP Element)</h1>

        <p className='text-gray-600 mb-6'>
          This heading renders immediately because it&apos;s outside the Suspense boundary. Only the slow component
          below shows a loading state.
        </p>

        {/* Only the slow component is wrapped — doesn't block the hero */}
        <Suspense
          fallback={
            <div className='mt-6 p-4 bg-gray-100 border border-gray-200 rounded-lg animate-pulse'>
              <div className='h-5 bg-gray-300 rounded w-48 mb-2' />
              <div className='h-4 bg-gray-200 rounded w-32' />
            </div>
          }
        >
          <SlowComponent />
        </Suspense>
      </div>
    </div>
  )
}
