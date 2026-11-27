// 첫 화면 사진의 next/image sizes 값. 화면(Photo)과 미리 받기(photo-warmup.tsx)가 같은 값을 써야
// 브라우저가 같은 크기의 사진 주소를 골라, 미리 받은 사진이 그대로 쓰인다. 한쪽만 바꾸면 미리 받은 사진이 버려진다.
export const PHOTO_SIZES = {
  /** Photo 의 기본값. 치료 프로그램 사진 */
  standard: "(min-width: 1024px) 480px, 100vw",
  /** 의료진 상세의 원장 사진 */
  doctorDetail: "288px",
  /** 의료진 목록 카드 */
  doctorCard: "(min-width: 768px) 320px, 100vw",
  /** 상담진 화면의 선생님 사진 */
  counselorProfile:
    "(min-width: 1024px) 360px, (min-width: 768px) 288px, 100vw",
  /** 내부시설의 큰 사진 */
  facilityMain: "(min-width: 1400px) 1200px, (min-width: 768px) 90vw, 100vw",
} as const
