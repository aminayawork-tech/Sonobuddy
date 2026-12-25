import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

/**
 * The visitor's country (2-letter code) from Vercel's edge, for the analytics
 * "Top countries". Registry Prep's site and apps are a static export with no
 * server of their own, so they ask here. Only the country is returned; no IP
 * or city is read or stored.
 */
const CORS = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'private, no-store' };

export function GET(req: NextRequest) {
  const raw = req.headers.get('x-vercel-ip-country') ?? '';
  const country = /^[A-Z]{2}$/.test(raw) ? raw : null;
  return NextResponse.json({ country }, { headers: CORS });
}
