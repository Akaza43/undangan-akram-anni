// Free photo & video storage for the admin uploads, using Vercel Blob
// (included free in Vercel's Hobby plan; it never charges, it only pauses when the
// monthly allowance is used up). Replaces Firebase Storage, which needs the paid
// Blaze plan.
//
// Only the logged-in admin may upload or delete files. Guests simply load the
// public file URLs, which Vercel serves from its fast global network.
import type { IncomingMessage } from 'node:http';
import { del } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { verifyAdminRequest } from './adminToken.js';

export interface MediaRouteResult {
  status: number;
  body: Record<string, unknown>;
}

const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

const NOT_CONFIGURED_MESSAGE =
  'Penyimpanan foto & video (Vercel Blob) belum diaktifkan. Ikuti langkah "Mengaktifkan Upload Foto & Video" di README.';

function isStoreConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function getMediaStoreStatus(): MediaRouteResult {
  return { status: 200, body: { configured: isStoreConfigured() } };
}

/** Gives the admin's browser a short-lived permission to upload one photo/video. */
export async function createMediaUploadPermission(
  authorizationHeader: string | null | undefined,
  body: unknown,
  request: Request | IncomingMessage
): Promise<MediaRouteResult> {
  const adminCheck = await verifyAdminRequest(authorizationHeader);
  if (!adminCheck.ok) return { status: adminCheck.status, body: adminCheck.body };
  if (!isStoreConfigured()) return { status: 503, body: { error: NOT_CONFIGURED_MESSAGE } };

  try {
    const result = await handleUpload({
      body: body as HandleUploadBody,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith('wedding/')) {
          throw new Error('Lokasi file tidak diizinkan.');
        }
        return {
          allowedContentTypes: ['image/*', 'video/*'],
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          cacheControlMaxAge: ONE_YEAR_SECONDS,
        };
      },
    });
    return { status: 200, body: result as unknown as Record<string, unknown> };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { status: 400, body: { error: `Gagal menyiapkan upload: ${message}` } };
  }
}

function isOurBlobUrl(url: string): boolean {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    return (
      protocol === 'https:' &&
      hostname.endsWith('.public.blob.vercel-storage.com') &&
      pathname.startsWith('/wedding/')
    );
  } catch {
    return false;
  }
}

/** Deletes an old photo/video that the admin replaced or removed. */
export async function deleteMediaFile(
  authorizationHeader: string | null | undefined,
  body: unknown
): Promise<MediaRouteResult> {
  const adminCheck = await verifyAdminRequest(authorizationHeader);
  if (!adminCheck.ok) return { status: adminCheck.status, body: adminCheck.body };
  if (!isStoreConfigured()) return { status: 503, body: { error: NOT_CONFIGURED_MESSAGE } };

  const url =
    typeof body === 'object' && body !== null && 'url' in body
      ? String((body as { url?: unknown }).url || '')
      : '';
  if (!isOurBlobUrl(url)) {
    return { status: 400, body: { error: 'Alamat file tidak dikenali.' } };
  }

  try {
    await del(url);
    return { status: 200, body: { deleted: true } };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { status: 500, body: { error: `Gagal menghapus file lama: ${message}` } };
  }
}
