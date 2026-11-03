import { Clock } from "lucide-react";

import { Photo } from "@/components/site/photo";
import { LinkButton } from "@/components/site/link-button";
import { intakeCopy } from "@/lib/dummy/intake-copy";
import { formatKstDateTime } from "@/lib/kst";
import { banners } from "../_dummy";

// 첫 화면. 모바일은 사진이 먼저, 데스크톱은 문장 왼쪽 + 사진 오른쪽(와이어프레임 HomeJFix 비율 0.85 : 1.35).
// 문구는 PRD 11-1 홈 2번. 제목 위 지역 한 줄은 두지 않는다(사용자 결정 2026-11-02). 설명 한 줄은 와이어프레임 HomeJFix 문구이고 병원 확인이 필요하다(확인 필요 27번). 사진 위치 이름은 사용자 요청으로 뺐다.
// 다음 초진 접수 일시는 초진 접수 화면과 같은 공유 더미(intake-copy)에서 읽는다.
// 캐러셀은 첫 장 한 장만 그린다. 자동 넘김·점 이동·포커스 정지는 Task 013 에서 붙인다(일시정지 버튼은 두지 않는다).
export function Hero() {
  const visible = banners.filter((banner) => banner.isVisible);
  const first = visible[0];

  return (
    <section aria-labelledby="hero-title">
      <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-10 md:px-6 md:py-16 lg:grid-cols-[0.85fr_1.35fr] lg:items-center lg:gap-10">
        <div className="flex flex-col items-start gap-4">
          <h1
            id="hero-title"
            className="font-heading text-display-2 font-bold text-foreground md:text-display-1"
          >
            <span className="block">전문의 3인이</span>
            <span className="block">함께 진료합니다</span>
          </h1>
          <p className="text-body text-muted-foreground md:text-body-lg">
            약물치료 외에도 인지행동치료와 뉴로모듈레이션 등 전문치료를 함께
            찾습니다.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <LinkButton href="/intake">초진 접수 안내</LinkButton>
            <LinkButton href="/location" variant="outline">
              <Clock aria-hidden className="size-5" strokeWidth={1.5} />
              진료시간 보기
            </LinkButton>
          </div>
          <p className="text-label text-muted-foreground">
            다음 초진 접수 · {formatKstDateTime(intakeCopy.nextOpenAt)}
          </p>
        </div>

        {/* 노출 사진이 0장이면 사진 영역을 숨긴다 */}
        {first ? (
          <div className="order-first flex flex-col gap-2 lg:order-none">
            <Photo
              image={first.image}
              priority
              className="aspect-[4/3] w-full"
            />
            <ol
              aria-label="사진 위치"
              className="flex items-center justify-end"
            >
              {visible.map((banner, index) => (
                <li key={banner.id}>
                  <button
                    type="button"
                    aria-label={`${banner.locationLabel} 사진 보기`}
                    aria-current={index === 0 ? "true" : undefined}
                    className="group flex min-h-11 min-w-11 items-center justify-center rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      aria-hidden
                      className={
                        index === 0
                          ? "h-2 w-6 rounded-full bg-primary"
                          : "size-2 rounded-full bg-input group-hover:bg-muted-foreground"
                      }
                    />
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>
    </section>
  );
}
