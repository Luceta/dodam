import Image from "next/image"

// 원본은 1382×995 지만 화면에는 높이 36px(폭 50px)로만 쓴다. width·height 를 표시 크기로 주어
// 내려받는 파일이 표시 크기(1배·2배)에 맞게 만들어지게 한다. 비율은 원본과 같다(995/1382 ≈ 36/50)
function SiteLogo() {
  return (
    <Image
      src="/images/dodam-logo.png"
      alt=""
      width={50}
      height={36}
      className="block h-9 w-auto shrink-0"
    />
  )
}

export { SiteLogo }
