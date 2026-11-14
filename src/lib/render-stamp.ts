// 서버가 화면을 만든 시각(ms). RefreshWhenRemembered 가 "브라우저가 기억한 화면인지"를 가릴 때,
// 다음 초진 접수 일시가 지났는지 비교할 때(next-open.ts) 쓴다.
// 요청 시점에 그리는 서버 컴포넌트에서만 부른다(connection() 뒤, 또는 관리자 화면). 미리 만들어 두는 화면에서는 부르지 않는다.
export function renderStamp(): number {
  return Date.now()
}
