import { Breadcrumb } from "@/components/site/breadcrumb";

// 초진 접수 하위 화면(글쓰기·글 보기)의 위치 표시 + 제목 + 설명 한 줄
function IntakePageHeader({
  crumb,
  title,
  lead,
}: {
  crumb: string;
  title: string;
  lead?: string;
}) {
  return (
    <div>
      <Breadcrumb
        items={[{ label: "초진 접수", href: "/intake" }, { label: crumb }]}
      />
      <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
        {title}
      </h1>
      {lead ? (
        <p className="mt-3 text-body text-muted-foreground">{lead}</p>
      ) : null}
    </div>
  );
}

export { IntakePageHeader };
