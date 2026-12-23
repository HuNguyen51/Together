import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';

import { uploadPlanImage } from '@/services/planService';
import { prepareImageForUpload } from '@/utils/prepareImage';

/** Ảnh đại diện hiện to nhất 112pt (336px ở màn 3x), nên 640px là đủ nét. */
const AVATAR_MAX_EDGE = 640;

type AvatarState =
  | { status: 'unchanged' }
  | { status: 'removed' }
  | { status: 'uploading' | 'failed'; uri: string; width: number; height: number }
  | { status: 'uploaded'; uri: string; key: string };

/**
 * Ảnh đại diện trong form Sửa hồ sơ. Ảnh được upload ngay khi chọn (như ảnh của buổi), nên lúc bấm Lưu thường đã xong.
 * `initialUrl`: ảnh đang có trên server, null nếu chưa có.
 */
export function useAvatarPhoto(initialUrl: string | null) {
  const [state, setState] = useState<AvatarState>({ status: 'unchanged' });
  // Số thứ tự lượt chọn: chọn ảnh khác hoặc xoá khi ảnh trước còn đang upload thì bỏ kết quả cũ.
  const turn = useRef(0);

  const upload = async (uri: string, width: number, height: number) => {
    const current = ++turn.current;
    setState({ status: 'uploading', uri, width, height });
    try {
      const prepared = await prepareImageForUpload(uri, width, height, AVATAR_MAX_EDGE);
      const { key } = await uploadPlanImage(prepared);
      if (turn.current === current) setState({ status: 'uploaded', uri, key });
    } catch {
      if (turn.current === current) setState({ status: 'failed', uri, width, height });
    }
  };

  /** Mở thư viện ảnh kèm bước cắt vuông của hệ điều hành. */
  const pick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      shape: 'oval',
      quality: 1, // nén một lần ở prepareImageForUpload
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    await upload(asset.uri, asset.width, asset.height);
  };

  const retry = () => {
    if (state.status === 'failed') void upload(state.uri, state.width, state.height);
  };

  /** Bỏ ảnh. Trên server chưa có ảnh nào thì coi như chưa đổi gì. */
  const remove = () => {
    turn.current++;
    setState({ status: initialUrl === null ? 'unchanged' : 'removed' });
  };

  let url: string | null = null;
  if ('uri' in state) url = state.uri;
  else if (state.status === 'unchanged') url = initialUrl;

  // Giá trị gửi trong `avatarKey`: undefined = không đổi, '' = xoá ảnh.
  let key: string | undefined;
  if (state.status === 'uploaded') key = state.key;
  else if (state.status === 'removed') key = '';

  return { status: state.status, url, key, changed: state.status !== 'unchanged', pick, retry, remove };
}
