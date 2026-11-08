// 검색 소유 확인 코드 정리(구글 Search Console·네이버 서치어드바이저 HTML 태그 방식).
// 원장이 태그 전체(<meta name="…" content="코드" />)를 붙여 넣어도 content 값만 뽑는다.
// 코드는 영문·숫자·-·_ 만 받는다. 그 밖의 글자가 있으면 잘못 넣은 것으로 보고 저장하지 않는다.
export const VERIFICATION_CODE_MAX_LENGTH = 200

const CONTENT_ATTRIBUTE = /content\s*=\s*["']([^"']*)["']/i
const CODE_PATTERN = /^[A-Za-z0-9_-]+$/

/** 빈 값은 "" (코드 지우기), 형식이 틀리면 null */
export function parseVerificationCode(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return ""
  const code = (trimmed.match(CONTENT_ATTRIBUTE)?.[1] ?? trimmed).trim()
  if (!code || code.length > VERIFICATION_CODE_MAX_LENGTH) return null
  return CODE_PATTERN.test(code) ? code : null
}
