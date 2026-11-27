"use client"

import { getImageProps } from "next/image"
import { useEffect } from "react"

// photo-warmup.tsx 가 넘긴 사진을 브라우저가 한가할 때 받아 둔다.
// 주소는 next/image 와 같은 방법(getImageProps)으로 만든다. srcset·sizes 가 같아야 브라우저가 화면과 같은 주소를 고른다.
// - 화면을 다 받은 뒤(load)에 시작해 첫 화면의 사진·글꼴과 다투지 않는다.
// - 데이터 절약 모드에서는 하지 않는다.

type SaveDataNavigator = Navigator & { connection?: { saveData?: boolean } }

/** 받아 둔 사진. 브라우저가 메모리에서 버리지 않게 붙들어 둔다 */
const kept: HTMLImageElement[] = []
let started = false

function PhotoWarmupLoader({
  photos,
}: {
  photos: readonly { src: string; sizes: string }[]
}) {
  useEffect(() => {
    if (started) return
    if ((navigator as SaveDataNavigator).connection?.saveData) return

    let timer = 0

    function load() {
      if (started) return
      started = true
      for (const { src, sizes } of photos) {
        const { props } = getImageProps({ src, alt: "", fill: true, sizes })
        const image = new window.Image()
        image.decoding = "async"
        // sizes 를 srcset 보다 먼저 정해야 브라우저가 화면과 같은 크기를 고른다
        if (props.sizes) image.sizes = props.sizes
        if (props.srcSet) image.srcset = props.srcSet
        image.src = props.src
        kept.push(image)
      }
    }

    function whenIdle() {
      // requestIdleCallback 이 없는 브라우저(사파리 일부)는 잠깐 뒤에 받는다
      if (typeof window.requestIdleCallback === "function")
        window.requestIdleCallback(load)
      else timer = window.setTimeout(load, 200)
    }

    if (document.readyState === "complete") whenIdle()
    else window.addEventListener("load", whenIdle, { once: true })
    return () => {
      window.removeEventListener("load", whenIdle)
      window.clearTimeout(timer)
    }
  }, [photos])

  return null
}

export { PhotoWarmupLoader }
