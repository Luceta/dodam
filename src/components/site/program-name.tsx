// 치료 프로그램 이름. "tDCS (경두개직류자극술)"처럼 괄호 풀이가 붙은 이름은
// 모바일(md 미만)에서만 괄호 앞에서 줄을 바꾸고, md 이상은 원래대로 한 줄로 이어 쓴다.
// 홈 카드와 치료 프로그램 페이지가 같이 쓴다. 감싸는 제목 태그(h2·h3)와 글자 크기는 쓰는 쪽이 정한다.
function ProgramName({ name }: { name: string }) {
  const match = name.match(/^(.+?)\s+(\(.+\))$/)
  if (!match) return name

  const [, abbr, gloss] = match
  return (
    <>
      {abbr} <span className="max-md:block">{gloss}</span>
    </>
  )
}

export { ProgramName }
