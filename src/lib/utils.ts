import { createCn } from "cn/config"

// 디자인 시스템의 글자 크기 스케일(globals.css @theme --text-*)을 font-size 묶음으로 알려 준다.
// 알려 주지 않으면 text-body 와 text-sm 을 다른 묶음으로 보고 둘 다 남겨, CSS 순서에 따라 결과가 바뀐다.
// 주의: components/ui(shadcn 원본)는 "cn" 패키지를 직접 import 해서 이 설정을 쓰지 않는다.
// 원본 안의 글자 크기를 덮어써야 하는 래퍼는 important(`text-body!`)로 고정한다.
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display-1",
            "display-2",
            "heading",
            "body-lg",
            "body",
            "label",
            "caption",
          ],
        },
      ],
    },
  },
})
