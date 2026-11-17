// 치료 프로그램 시드 원본(PRD 7-5, 원문 순서 4종). 2차에 Payload Global treatment-programs 로 옮겨 직원이 관리 화면에서 고친다
// (scripts/seed-content.ts). 공개 화면은 이 파일을 읽지 않는다. 01 은 대상이 명시되지 않았다. 부제는 원문에 없다.
export const programs = [
  {
    number: "01",
    image: {
      src: "/images/clinic program/brain _map.jpg",
      alt: "브레인맵 기반 평가 사진",
    },
    name: "브레인맵 기반 평가",
    description:
      "치료의 시작과 진행 과정 동안 '브레인맵'을 사용하여 치료 효과 평가",
    target: undefined,
  },
  {
    number: "02",
    image: { src: "/images/clinic program/tdcs.png", alt: "tDCS 치료 사진" },
    name: "tDCS (경두개직류자극술)",
    description:
      "미세 전류로 좌우뇌의 전전두엽 피질을 자극하여 광범위한 전두엽 영역 활성화. 재택치료 가능",
    target: "우울증, 번아웃, 불안장애, 인지저하",
  },
  {
    number: "03",
    image: { src: "/images/clinic program/rtms.jpg", alt: "rTMS 치료 사진" },
    name: "rTMS (경두개자기자극술)",
    description:
      "두뇌에 자기장을 일으켜 뇌의 특정부위 신경세포를 활성화하는 자기장 치료법",
    target: "우울증, 불안장애, 불면증, 이명",
  },
  {
    number: "04",
    image: {
      src: "/images/clinic program/clinic_4.jpg",
      alt: "집중면담치료 사진",
    },
    name: "집중면담치료",
    description:
      "고착되어 있던 '정서'와 '인지'와 '행동'의 상호작용에 개입하여 새로운 패턴을 만들기 위한 인지행동치료와 지지정신치료. 변증행동치료(DBT), 도식치료(Schema therapy) 등",
    target: "성격장애, 자존감 저하, 대인관계 문제",
  },
] as const
