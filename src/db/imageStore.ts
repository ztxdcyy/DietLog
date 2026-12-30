import { ulid } from 'ulid';
import { openDietLogDB } from './schema';
import type { ImageBlobRecord } from '../types';

export interface ImageStore {
  saveImage(imageKey: string, fullBlob: Blob, thumbBlob: Blob): Promise<ImageBlobRecord>;
  getImage(imageKey: string): Promise<ImageBlobRecord | undefined>;
  deleteImage(imageKey: string): Promise<void>;
}

function nowISO(): string {
  return new Date().toISOString();
}

/** imageKey 形如 2026/12/{mealId}_0，取前 7 位转成 2026-12。 */
function monthKeyOf(imageKey: string): string {
  return imageKey.slice(0, 7).replace('/', '-');
}

export async function createImageStore(): Promise<ImageStore> {
  const db = await openDietLogDB();

  async function saveImage(imageKey: string, fullBlob: Blob, thumbBlob: Blob): Promise<ImageBlobRecord> {
    const record: ImageBlobRecord = {
      imageKey,
      fullBlob,
      thumbBlob,
      mimeType: 'image/jpeg',
      byteSize: fullBlob.size,
      remoteSynced: false,
    };

    const tx = db.transaction<['image_blobs', 'sync_outbox'], 'readwrite'>(['image_blobs', 'sync_outbox'], 'readwrite');
    await tx.objectStore('image_blobs').add(record);
    await tx.objectStore('sync_outbox').add({
      id: ulid(),
      kind: 'upload_image',
      targetId: imageKey,
      monthKey: monthKeyOf(imageKey),
      retryCount: 0,
      lastError: null,
      createdAt: nowISO(),
    });
    await tx.done;

    return record;
  }

  async function getImage(imageKey: string): Promise<ImageBlobRecord | undefined> {
    return db.get('image_blobs', imageKey);
  }

  async function deleteImage(imageKey: string): Promise<void> {
    const tx = db.transaction<['image_blobs', 'sync_outbox'], 'readwrite'>(['image_blobs', 'sync_outbox'], 'readwrite');
    await tx.objectStore('image_blobs').delete(imageKey);
    await tx.objectStore('sync_outbox').add({
      id: ulid(),
      kind: 'delete_image',
      targetId: imageKey,
      monthKey: monthKeyOf(imageKey),
      retryCount: 0,
      lastError: null,
      createdAt: nowISO(),
    });
    await tx.done;
  }

  return { saveImage, getImage, deleteImage };
}
