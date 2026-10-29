import Image from "next/image"

function SiteLogo() {
  return (
    <Image
      src="/images/dodam-logo.png"
      alt=""
      width={1382}
      height={995}
      className="block h-9 w-auto shrink-0"
    />
  )
}

export { SiteLogo }
