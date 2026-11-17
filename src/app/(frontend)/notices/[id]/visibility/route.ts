import { findVisibleNotice } from "@/lib/content/visible-notice";

// 공지 상세(/notices/[id])를 보여도 되는지 Proxy(src/proxy.ts)가 묻는 주소(PRD 13-5, F012). 답은 { visible: true|false }.
// Proxy 는 Netlify 에서 엣지 함수로 묶이고 C++ 애드온(sharp)이 들어가면 빌드가 멈춘다(OpenNext Netlify 어댑터
// src/build/functions/edge.ts). 그래서 Proxy 는 Payload·DB 를 부르지 않고, DB 를 읽는 판단은 서버 함수인 이 주소가 한다.
// 페이지와 같은 판단(findVisibleNotice)이라 둘이 어긋나지 않는다. 공지 내용은 캐시에서 읽고(태그 notices,
// 저장하면 revalidate.ts 가 비운다) 게시일은 요청마다 비교한다. 참·거짓만 준다(초안 내용이 새지 않는다).
// 보이지 않을 때도 404 가 아니라 200 으로 답한다. 404 를 받으면 앞단이 다른 주소(.html, /index.html)를 다시 찾아
// 답이 늦어진다(Netlify CLI utils/proxy.js "mimic the CDN behavior", 로컬에서 함수를 네 번 더 불러 5초를 넘겼다).
// 게시일이 지나면 같은 주소의 답이 바뀌므로 브라우저·CDN 에 남기지 않는다.
// 주소가 /notices/:id 보다 한 단계 깊어 Proxy matcher 에 걸리지 않는다(자기 자신을 다시 묻지 않는다).
export async function GET(
  _request: Request,
  { params }: RouteContext<"/notices/[id]/visibility">,
) {
  const found = await findVisibleNotice((await params).id);
  return Response.json(
    { visible: Boolean(found) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
