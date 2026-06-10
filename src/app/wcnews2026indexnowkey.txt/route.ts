import { NextResponse } from 'next/server';
import { getIndexNowKeyFile } from '@/lib/auto-ping';

export const dynamic = 'force-static';

export async function GET() {
  return new NextResponse(getIndexNowKeyFile(), {
    headers: { 'Content-Type': 'text/plain' },
  });
}
