import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const jobs = await db.generationJob.findMany({
    where: { status: { in: ['pending', 'running', 'failed'] } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(jobs)
}
