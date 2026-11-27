import { PhotoWarmupLoader } from "@/components/site/photo-warmup-loader"
import { firstFacilityPhoto } from "@/lib/content/facility-zones"
import { PHOTO_SIZES } from "@/lib/content/photo-sizes"
import {
  getCounselors,
  getDoctors,
  getFacilityGallery,
  getTreatmentPrograms,
} from "@/lib/content/queries"
import type { StaticImage } from "@/lib/content/types"

// 메뉴 화면에 들어가면 처음 보이는 사진을 미리 받아 둔다(사용자 결정 2026-11-27). 아무것도 그리지 않는다.
// 사진은 화면이 그려진 뒤에야 받기 시작해서 글보다 0.05~0.1초 늦게 나타났다(2026-11-27 실측).
// 본문을 비워 두고 사진을 기다리게 했더니 누를 때마다 깜빡여서, 기다리는 대신 미리 받아 두는 쪽으로 바꿨다.
// 받아 둔 사진은 그 화면이 그려지는 순간 글과 함께 보인다. 못 받아 둔 사진은 0.3초에 걸쳐 나타난다(photo-image.tsx).
// 어느 사진이 첫 화면인지는 각 화면의 Photo priority 와 맞춘다. sizes 는 photo-sizes.ts 를 같이 쓴다.
export async function PhotoWarmup() {
  const [doctors, counselors, programs, gallery] = await Promise.all([
    getDoctors(),
    getCounselors(),
    getTreatmentPrograms(),
    getFacilityGallery(),
  ])
  const firstScreen: { image: StaticImage | undefined; sizes: string }[] = [
    ...doctors.flatMap((doctor) => [
      { image: doctor.photo, sizes: PHOTO_SIZES.doctorDetail },
      { image: doctor.photo, sizes: PHOTO_SIZES.doctorCard },
    ]),
    ...counselors.map((counselor) => ({
      image: counselor.photo,
      sizes: PHOTO_SIZES.counselorProfile,
    })),
    { image: programs[0]?.image, sizes: PHOTO_SIZES.standard },
    {
      image: firstFacilityPhoto(gallery.items),
      sizes: PHOTO_SIZES.facilityMain,
    },
  ]
  const photos = firstScreen.flatMap(({ image, sizes }) =>
    image?.src ? [{ src: image.src, sizes }] : [],
  )
  return <PhotoWarmupLoader photos={photos} />
}
