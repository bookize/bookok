/**
 * 도서 표지 이미지 URL 유틸리티.
 *
 * Capacitor(static export) 빌드는 Next.js Image Optimization을 쓸 수 없어 원본 URL을 그대로 쓴다.
 * 북콕 키즈는 Supabase Storage 리사이징 프록시를 거쳤지만, 새 앱은 Supabase를 쓰지 않으므로
 * 지금은 원본을 그대로 돌려준다. (필요해지면 Cloud CDN / 이미지 변환 서비스를 여기에만 붙이면 된다.)
 */

/** 사전 정의된 이미지 사이즈 프리셋 — 호출부 호환용으로 유지 */
export type ImageSizePreset = 'thumbnail' | 'card' | 'detail' | 'full';

const FALLBACK = '/images/logo_transparent_v2.png';

export function getOptimizedImageUrl(
  src: string | undefined | null,
  ...args: [preset?: ImageSizePreset]
): string {
  void args; // 사이즈 프리셋은 호출부 호환을 위해 받기만 한다
  return src && src.startsWith('http') ? src : FALLBACK;
}

export function getResizedImageUrl(
  src: string | undefined | null,
  ...args: [width?: number, height?: number, quality?: number]
): string {
  void args;
  return src && src.startsWith('http') ? src : FALLBACK;
}
