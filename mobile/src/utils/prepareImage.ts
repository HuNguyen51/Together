import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Cạnh dài tối đa của ảnh gửi lên server. Đủ nét cho màn chi tiết, nhẹ khi đi qua Wi-Fi. */
const MAX_EDGE = 1600;
const JPEG_QUALITY = 0.7;

/**
 * Thu nhỏ ảnh (cạnh dài ≤ `maxEdge`, mặc định 1600px) và lưu lại thành JPEG trước khi upload.
 * Lưu lại cũng đổi HEIC của iPhone sang JPEG và bỏ phần lớn EXIF (có thể chứa toạ độ GPS).
 * `width`/`height` là kích thước gốc từ image picker; 0 = không biết, khi đó giữ nguyên kích thước.
 */
export async function prepareImageForUpload(
  uri: string,
  width: number,
  height: number,
  maxEdge: number = MAX_EDGE,
): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  const longest = Math.max(width, height);
  if (longest > maxEdge) {
    // Chỉ đặt một cạnh, cạnh còn lại tự tính để giữ tỉ lệ.
    context.resize(width >= height ? { width: maxEdge, height: null } : { width: null, height: maxEdge });
  }
  const image = await context.renderAsync();
  const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return result.uri;
}
