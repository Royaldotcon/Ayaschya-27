import { cachedFetch } from './cache';

export const DEFAULT_GALLERY_DRIVE_FOLDER_ID = '1JVVoPNFaGHBVbNRnj-AQpT05Fry3dDGc';

export interface DriveGalleryPhoto {
  id: string;
  fileId: string;
  filename: string;
  title: string;
  imageUrl: string;
  thumbUrl: string;
  category: string;
}

const IMAGE_FILE_RE = /\.(jpe?g|png|webp|avif|gif)$/i;
const lastKnownGood = new Map<string, DriveGalleryPhoto[]>();

export function extractDriveFolderId(rawValue: string | undefined, fallbackId: string): string {
  const value = (rawValue || '').trim();
  if (!value) return fallbackId;
  const urlMatch = value.match(/folders\/([A-Za-z0-9_-]{10,})/);
  if (urlMatch) return urlMatch[1];
  const idMatch = value.match(/^([A-Za-z0-9_-]{10,})$/);
  return idMatch ? idMatch[1] : fallbackId;
}

export function getGalleryDriveFolderId(): string {
  return extractDriveFolderId(
    process.env.GOOGLE_DRIVE_GALLERY_FOLDER_ID,
    DEFAULT_GALLERY_DRIVE_FOLDER_ID
  );
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export function formatGalleryTitle(filename: string): string {
  const base = filename
    .replace(IMAGE_FILE_RE, '')
    .replace(/^[_-]+/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!base) return 'Ayaschya Archive';

  return base
    .split(' ')
    .map((word) => {
      if (/^[A-Z]{2,}\d*$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function parseEmbeddedDriveGalleryHtml(html: string): DriveGalleryPhoto[] {
  const chunks = html.split('id="entry-');
  if (chunks.length <= 1) return [];

  const photos: DriveGalleryPhoto[] = [];
  const seenFileIds = new Set<string>();

  for (let i = 1; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    const idMatch = chunk.match(/^([A-Za-z0-9_-]{10,})"/);
    const titleMatch = chunk.match(/class="flip-entry-title">([^<]+)</);
    if (!idMatch || !titleMatch) continue;

    const fileId = idMatch[1];
    if (seenFileIds.has(fileId)) continue;

    const filename = decodeHtmlEntities(titleMatch[1].trim());
    if (!IMAGE_FILE_RE.test(filename)) continue;

    seenFileIds.add(fileId);
    photos.push({
      id: `drive-${fileId}`,
      fileId,
      filename,
      title: formatGalleryTitle(filename),
      imageUrl: `https://lh3.googleusercontent.com/d/${fileId}=w1200`,
      thumbUrl: `https://lh3.googleusercontent.com/d/${fileId}=w800`,
      category: 'Live Archive',
    });
  }

  return photos;
}

async function fetchDriveGalleryFolder(folderId: string): Promise<DriveGalleryPhoto[]> {
  try {
    const response = await fetch(
      `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#grid`,
      {
        headers: {
          'User-Agent': 'Ayaschya27-GallerySync/1.0',
          Accept: 'text/html,application/xhtml+xml',
        },
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!response.ok) {
      return [];
    }

    const html = await response.text();
    return parseEmbeddedDriveGalleryHtml(html);
  } catch {
    return [];
  }
}

export async function getDriveGalleryPhotos(
  explicitFolderId?: string
): Promise<DriveGalleryPhoto[]> {
  const folderId = explicitFolderId
    ? extractDriveFolderId(explicitFolderId, DEFAULT_GALLERY_DRIVE_FOLDER_ID)
    : getGalleryDriveFolderId();

  return cachedFetch(
    `drive:gallery:${folderId}`,
    async () => {
      const items = await fetchDriveGalleryFolder(folderId);
      if (items.length > 0) {
        lastKnownGood.set(folderId, items);
        return items;
      }
      // Fall back to last known photos if a transient Drive timeout occurs.
      return lastKnownGood.get(folderId) ?? [];
    },
    { ttlSeconds: 120, staleSeconds: 600 }
  );
}
