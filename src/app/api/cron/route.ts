import { NextResponse } from 'next/server';
import { execSync } from 'child_process';
import path from 'path';
import { revalidatePath } from 'next/cache';
import { clearNewsCache } from '@/lib/news';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const expectedSecret = process.env.CRON_SECRET;

  // Only enforce auth if CRON_SECRET is explicitly set
  if (expectedSecret && authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const projectRoot = process.cwd();
    const scriptPath = path.join(projectRoot, 'scripts', 'fetch-news.ts');

    console.log('Running fetch script:', scriptPath);
    const result = execSync(`npx tsx ${scriptPath}`, {
      cwd: projectRoot,
      timeout: 120_000,
      encoding: 'utf-8',
    });

    console.log('Fetch result:', result.slice(-200));

    // Clear in-memory cache so next requests see fresh data
    clearNewsCache();

    // Trigger ISR revalidation for all pages
    revalidatePath('/', 'layout');

    return NextResponse.json({
      success: true,
      output: result.slice(-500),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Cron error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
