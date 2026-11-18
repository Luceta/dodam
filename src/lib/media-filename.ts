// 사진(media) 저장 파일 이름. Supabase Storage 는 한글 등 ASCII 밖 글자가 든 키를 받지 않는다
// (InvalidKey, 2026-11-17 Netlify 빌드의 기본 내용 넣기에서 doctors-임미정.jpg 로 확인).
// 그래서 저장 이름은 영문·숫자·"-"·"_"·"." 만 쓴다. 관리 화면 업로드(media-upload.ts), Media 컬렉션 훅(Media.ts),
// 기본 내용 넣기(scripts/seed-content.ts)가 같은 규칙을 쓴다. 브라우저와 서버 양쪽에서 쓰므로 순수 함수로 둔다.
// - 그 밖의 글자 묶음은 "-" 하나로 바꾼다(공백 → "-" 는 예전 시드 규칙과 같다).
// - 바꾼 글자가 공백이 아니면 원래 이름에서 만든 8자리 표시를 붙인다. "의사-임미정"·"의사-박미희" 처럼
//   한글만 다른 이름이 같은 저장 이름이 되지 않게 한다. 같은 원래 이름이면 늘 같은 결과다(시드가 이름으로 다시 찾는다).
// - 이미 안전한 이름은 그대로 돌려준다(두 번 거쳐도 같다).

const SAFE_CHARS = /[^A-Za-z0-9._-]+/g

/** FNV-1a 32비트를 16진수 8자리로. 암호용이 아니라 이름이 겹치지 않게 하는 표시다 */
function shortHash(value: string): string {
  let hash = 0x811c9dc5
  for (const char of value) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, "0")
}

export function safeMediaFilename(name: string): string {
  const dot = name.lastIndexOf(".")
  const rawBase = dot > 0 ? name.slice(0, dot) : name
  const rawExt = dot > 0 ? name.slice(dot + 1) : ""
  const ext = /^[A-Za-z0-9]{1,10}$/.test(rawExt) ? rawExt.toLowerCase() : ""
  const base = rawBase.replace(SAFE_CHARS, "-").replace(/^[-.]+|[-.]+$/g, "")
  // 공백만 바뀌었으면(예: "clinic program") 표시를 붙이지 않는다
  const changedBeyondSpaces = /[^A-Za-z0-9._\s-]/.test(rawBase)
  const stem = changedBeyondSpaces
    ? `${base || "file"}-${shortHash(rawBase)}`
    : base || "file"
  return ext ? `${stem}.${ext}` : stem
}
