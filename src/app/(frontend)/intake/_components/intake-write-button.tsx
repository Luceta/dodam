import { Info } from "lucide-react";

import { Button } from "@/components/site/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/site/dialog";
import { LinkButton } from "@/components/site/link-button";
import type { IntakeCopy } from "@/lib/content/types";
import { formatKstDateTime } from "@/lib/kst";

// 글쓰기 버튼(PRD 11-1, 13-2). 열림 → 글쓰기 화면 링크, 마감 → 마감 안내창.
// 안내창은 site/dialog(오버레이 없음, PC·모바일 같음). 열릴 때 포커스 이동, ESC·확인으로 닫기,
// 닫은 뒤 글쓰기 버튼으로 포커스 복귀는 프리미티브가 맡는다. 마감 여부를 서버에서 읽어 넘기는 것은 Task 014.
// 빨강은 쓰지 않고 아이콘 + 글자로 알린다(PRD 13-2).
function IntakeWriteButton({
  isOpen,
  copy,
}: {
  isOpen: boolean;
  copy: Pick<IntakeCopy, "nextOpenAt" | "closedNotice">;
}) {
  // 여백 안에 두는 주 버튼. 누르는 영역 44px 이상(와이어프레임 52px)
  const className = "min-h-13 w-full md:w-auto md:min-w-36";

  if (isOpen) {
    return (
      <LinkButton href="/intake/new" className={className}>
        글쓰기
      </LinkButton>
    );
  }

  return (
    <Dialog>
      <DialogTrigger render={<Button className={className} />}>
        글쓰기
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="flex items-start gap-2">
          <Info
            aria-hidden
            className="mt-1.5 size-5 shrink-0"
            strokeWidth={1.5}
          />
          초진접수가 마감되었습니다
        </DialogTitle>
        <DialogDescription>
          다음 초진 접수는 <b>{formatKstDateTime(copy.nextOpenAt)}</b>
          부터입니다.
        </DialogDescription>
        <p className="mt-2 text-label text-muted-foreground">
          {copy.closedNotice}
        </p>
        <div className="mt-6 flex justify-end">
          <DialogClose render={<Button />}>확인</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { IntakeWriteButton };
