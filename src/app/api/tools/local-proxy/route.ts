import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);

/**
 * Proxy aman khusus localhost (127.0.0.1 / localhost) untuk menghubungkan
 * panel Tools /manajemen ke server lokal opsional:
 * - rembg (http://127.0.0.1:7000/api/remove)
 * - Umi-OCR (http://127.0.0.1:1224/api/ocr)
 * - MinerU / Marker (http://127.0.0.1:8000/file_parse)
 */
export async function POST(req: NextRequest) {
  try {
    const targetUrl = req.nextUrl.searchParams.get('target');
    if (!targetUrl) {
      return NextResponse.json({ error: 'Parameter target wajib diisi.' }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return NextResponse.json({ error: 'Format URL target tidak valid.' }, { status: 400 });
    }

    if (!ALLOWED_LOCAL_HOSTS.has(parsed.hostname) || !['http:', 'https:'].includes(parsed.protocol)) {
      return NextResponse.json(
        { error: 'Proxy hanya mengizinkan koneksi ke server lokal (127.0.0.1 / localhost).' },
        { status: 403 }
      );
    }

    const contentType = req.headers.get('content-type') || '';
    const bodyBuffer = await req.arrayBuffer();

    const upstream = await fetch(parsed.toString(), {
      method: 'POST',
      headers: contentType ? { 'content-type': contentType } : undefined,
      body: bodyBuffer,
    });

    const outType = upstream.headers.get('content-type') || 'application/octet-stream';
    const outBuf = await upstream.arrayBuffer();

    return new NextResponse(outBuf, {
      status: upstream.status,
      headers: {
        'content-type': outType,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        error:
          err?.message ||
          'Gagal terhubung ke server lokal. Pastikan aplikasi/service lokal sedang berjalan.',
      },
      { status: 502 }
    );
  }
}
