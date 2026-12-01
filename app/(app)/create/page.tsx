import { Suspense } from 'react'
import { CreateForm } from '@/components/create/CreateForm'

export default function CreatePage() {
  return (
    <Suspense fallback={null}>
      <CreateForm />
    </Suspense>
  )
}
