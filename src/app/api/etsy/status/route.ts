import { NextRequest, NextResponse } from 'next/server';
import { resolveWorkspaceUser } from '@/lib/etsy/extension-auth.server';
import { loadEtsySuiteWorkspace } from '@/lib/etsy/server';

export async function GET(request: NextRequest) {
  const auth = await resolveWorkspaceUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const workspace = await loadEtsySuiteWorkspace(auth.userId);
  return NextResponse.json(workspace);
}
