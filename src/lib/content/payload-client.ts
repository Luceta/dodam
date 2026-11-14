import config from "@payload-config"
import { getPayload } from "payload"

// 콘텐츠 조회용 Payload 인스턴스. getPayload 가 프로세스 안에서 인스턴스를 재사용한다(DB 연결도 한 벌).
export function getContentPayload() {
  return getPayload({ config })
}
