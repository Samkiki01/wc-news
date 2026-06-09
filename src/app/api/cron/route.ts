import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearNewsCache } from '@/lib/news';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Clear in-memory cache so next requests fetch fresh RSS data
    clearNewsCache();

    // Trigger ISR revalidation for all pages
    revalidatePath('/', 'layout');

    return NextResponse.json({
      success: true,
      message: 'Cache cleared and revalidation triggered',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Cron error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
