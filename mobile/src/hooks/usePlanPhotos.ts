import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';

import { uploadPlanImage } from '@/services/planService';
import { prepareImageForUpload } from '@/utils/prepareImage';

/** Giống server (docs/02 plan_images): tối đa 10 ảnh mỗi plan. */
export const MAX_PLAN_PHOTOS = 10;
/** Số ảnh upload cùng lúc, để không nghẽn Wi-Fi yếu. */
const UPLOAD_CONCURRENCY = 3;

export type PlanPhotoStatus = 'uploading' | 'uploaded' | 'failed';

/** Một ảnh trong form tạo plan. `uri` là ảnh trên máy để xem trước; `key` có sau khi upload xong. */
export type PlanPhoto = {
  id: string;
  uri: string;
  width: number;
  height: number;
  status: PlanPhotoStatus;
  key?: string;
};

let nextId = 0;

/** Chạy `task` cho từng phần tử, tối đa `limit` việc cùng lúc. */
async function runWithLimit<T>(items: T[], limit: number, task: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
      await task(item);
    }
  });
  await Promise.all(workers);
}

/**
 * Ảnh của form tạo plan (M-05). Ảnh được upload ngay khi chọn, nên lúc bấm Đăng thường đã xong.
 * Thứ tự mảng là thứ tự hiển thị; ảnh đầu là thumbnail.
 */
export function usePlanPhotos() {
  const [photos, setPhotos] = useState<PlanPhoto[]>([]);

  const update = (id: string, patch: Partial<PlanPhoto>) =>
    setPhotos((current) => current.map((photo) => (photo.id === id ? { ...photo, ...patch } : photo)));

  const upload = async (photo: PlanPhoto) => {
    update(photo.id, { status: 'uploading' });
    try {
      const prepared = await prepareImageForUpload(photo.uri, photo.width, photo.height);
      const { key } = await uploadPlanImage(prepared);
      update(photo.id, { status: 'uploaded', key });
    } catch {
      update(photo.id, { status: 'failed' });
    }
  };

  /** Mở thư viện ảnh (không cần xin quyền với ảnh, theo docs expo-image-picker SDK 58). */
  const pick = async () => {
    const remaining = MAX_PLAN_PHOTOS - photos.length;
    if (remaining <= 0) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      orderedSelection: true,
      quality: 1, // nén một lần ở prepareImageForUpload
    });
    if (result.canceled) return;

    const added: PlanPhoto[] = result.assets.slice(0, remaining).map((asset) => ({
      id: `photo-${nextId++}`,
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
      status: 'uploading',
    }));
    setPhotos((current) => [...current, ...added].slice(0, MAX_PLAN_PHOTOS));
    await runWithLimit(added, UPLOAD_CONCURRENCY, upload);
  };

  const remove = (id: string) => setPhotos((current) => current.filter((photo) => photo.id !== id));

  /** Đưa ảnh lên đầu danh sách để làm thumbnail. */
  const makeCover = (id: string) =>
    setPhotos((current) => {
      const photo = current.find((p) => p.id === id);
      return photo ? [photo, ...current.filter((p) => p.id !== id)] : current;
    });

  const retry = (id: string) => {
    const photo = photos.find((p) => p.id === id);
    if (photo) void upload(photo);
  };

  return {
    photos,
    pick,
    remove,
    makeCover,
    retry,
    isUploading: photos.some((photo) => photo.status === 'uploading'),
    hasFailed: photos.some((photo) => photo.status === 'failed'),
    /** Key theo đúng thứ tự hiển thị, để gửi trong `imageKeys`. */
    keys: photos.flatMap((photo) => (photo.key ? [photo.key] : [])),
  };
}
