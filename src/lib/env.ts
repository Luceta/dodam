import { readMediaStorage, type MediaStorageConfig } from "./media-storage"

// 서버 전용: 서버 비밀값을 읽는다. 클라이언트 컴포넌트에서 import 하지 않는다.
// 비어 있으면 조용히 빈 값으로 실행하지 않고 변수 이름만 담은 오류를 던진다.
// 오류 메시지에는 값을 절대 넣지 않는다.

export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value || !value.trim()) {
    throw new Error(
      `환경변수 ${name} 이(가) 비어 있습니다. .env.example 을 참고해 설정하세요.`,
    )
  }
  return value
}

export function getCoreEnv() {
  return {
    payloadSecret: requireEnv("PAYLOAD_SECRET"),
    databaseUrl: requireEnv("DATABASE_URL"),
  }
}

// 사진 저장소(Supabase Storage bucket, S3 호환) 설정. 규칙은 media-storage.ts 에 있다.
// undefined 면 저장소 플러그인이 꺼지고 media 는 로컬 디스크(프로젝트의 media/ 폴더)에 저장된다.
export function getMediaStorage(): MediaStorageConfig | undefined {
  return readMediaStorage(process.env)
}

// 키 이름은 제안안이다(확정 전). 길이·형식 규칙은 근거가 없어 두지 않는다.
export function getIntakeKeys() {
  const keys = {
    encryptionKey: requireEnv("INTAKE_ENCRYPTION_KEY"),
    phoneHashKey: requireEnv("INTAKE_PHONE_HASH_KEY"),
    viewTokenKey: requireEnv("INTAKE_VIEW_TOKEN_KEY"),
    ipHashKey: requireEnv("INTAKE_IP_HASH_KEY"),
  }
  // PRD 13-1: phoneHash 키는 암호화 키와 다른 서버 비밀키여야 한다
  if (keys.encryptionKey === keys.phoneHashKey) {
    throw new Error(
      "INTAKE_ENCRYPTION_KEY 와 INTAKE_PHONE_HASH_KEY 는 서로 다른 값이어야 합니다.",
    )
  }
  return keys
}
