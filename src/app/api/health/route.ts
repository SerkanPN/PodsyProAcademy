import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'podsypro-academy',
    timestamp: new Date().toISOString(),
  });
}
