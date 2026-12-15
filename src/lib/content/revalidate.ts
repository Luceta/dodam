// 수정 즉시 반영(PRD 19장 F028): Payload 저장·삭제 훅에서 콘텐츠 캐시 태그를 즉시 만료한다.
// - Payload 저장은 REST 라우트(Route Handler)에서 돌아 Server Action 전용인 updateTag 를 못 쓴다.
//   그래서 revalidateTag(tag, { expire: 0 }) 로 만료한다. 다음 요청은 옛 내용을 받지 않고 새로 읽는다(revalidateTag.md).
// - 만료는 요청이 끝날 때 한꺼번에 적용된다(next 의 pendingRevalidatedTags). 훅이 DB 커밋 전에 돌아도
//   Payload REST 는 커밋한 뒤 응답하므로 옛 데이터가 다시 캐시되지 않는다(확인 필요 44번의 앞 절반).
// - 시드·스크립트는 context.skipRevalidate 로 건너뛴다. 넘기지 않고 요청 밖(payload run)에서 불리면
//   revalidateTag 가 "static generation store missing" 예외를 던지는데, 캐시 만료 때문에 저장이 실패하면 안 되므로 삼킨다.
// - Payload CLI 도 이 파일을 불러오므로 server-only 를 import 하지 않는다(CLI 에서는 react-server 조건이 없어 예외).
import { revalidateTag } from "next/cache"
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
  PayloadRequest,
} from "payload"

import { contentTags, type ContentTag } from "./tags"

/** 저장·삭제하면 자기 태그를 만료하는 컬렉션·Global slug 와 태그 */
export const slugTags = {
  "staff-members": contentTags.staffMembers,
  books: contentTags.books,
  notices: contentTags.notices,
  banners: contentTags.banners,
  popups: contentTags.popups,
  faqs: contentTags.faqs,
  "clinic-hours": contentTags.clinicHours,
  "clinic-info": contentTags.clinicInfo,
  "facility-gallery": contentTags.facilityGallery,
  "treatment-programs": contentTags.treatmentPrograms,
  "home-hero": contentTags.homeHero,
  // 다음 접수 일시·마감 안내문(getIntakeCopy). 접수 열림·마감(isOpen)은 캐시하지 않아 상관없다
  "intake-settings": contentTags.intakeCopy,
} as const satisfies Record<string, ContentTag>

export type ContentSlug = keyof typeof slugTags
export type ContentCollectionSlug = Exclude<
  ContentSlug,
  | "clinic-hours"
  | "clinic-info"
  | "facility-gallery"
  | "treatment-programs"
  | "home-hero"
  | "intake-settings"
>
export type ContentGlobalSlug = Exclude<ContentSlug, ContentCollectionSlug>

/**
 * 지울 때 함께 바뀌는 다른 태그. DB 외래 키가 상대 문서를 고친다(마이그레이션 20261114_030418).
 * - 의료진·상담진을 지우면 books_rels 행이 함께 지워져(ON DELETE cascade) 번역서의 번역자 목록이 바뀐다
 * - 공지를 지우면 팝업의 연결 공지가 비워진다(ON DELETE set null)
 * 저장(내용 수정)은 상대 문서의 값을 바꾸지 않는다. 공개 화면 데이터가 상대를 id 로만 가리키기 때문이다(types.ts).
 */
const deleteAlsoTags: Partial<Record<ContentCollectionSlug, ContentTag[]>> = {
  "staff-members": [contentTags.books],
  notices: [contentTags.popups],
}

export function tagsForChange(slug: ContentSlug): ContentTag[] {
  return [slugTags[slug]]
}

export function tagsForDelete(slug: ContentCollectionSlug): ContentTag[] {
  return [slugTags[slug], ...(deleteAlsoTags[slug] ?? [])]
}

/** slug 에 대응하는 태그. 콘텐츠가 아닌 slug(users 등)는 undefined */
export function tagForSlug(slug: string): ContentTag | undefined {
  return Object.hasOwn(slugTags, slug)
    ? slugTags[slug as ContentSlug]
    : undefined
}

type RevalidateRequest = Pick<PayloadRequest, "context"> & {
  payload?: Pick<PayloadRequest["payload"], "logger">
}

/** 시드·스크립트가 넘긴 건너뛰기 표시 */
export function shouldSkipRevalidate(req: Pick<PayloadRequest, "context">) {
  return req.context?.skipRevalidate === true
}

/**
 * 태그들을 즉시 만료한다. skipRevalidate 면 건너뛰고, 요청 밖 등에서 예외가 나면 경고만 남긴다.
 * 돌려주는 값은 실제로 만료한 태그(테스트·로그용)
 */
export function revalidateContent(
  tags: readonly string[],
  req: RevalidateRequest,
): string[] {
  if (shouldSkipRevalidate(req)) return []
  const done: string[] = []
  for (const tag of new Set(tags)) {
    try {
      revalidateTag(tag, { expire: 0 })
      done.push(tag)
    } catch (error) {
      req.payload?.logger?.warn(
        `캐시 태그 ${tag} 를 만료하지 못했습니다(요청 밖 실행 등). 저장은 계속합니다: ${
          error instanceof Error ? error.message : String(error)
        }`,
      )
    }
  }
  return done
}

/** 컬렉션 hooks 에 펼쳐 넣는 afterChange·afterDelete */
export function revalidateCollectionHooks(slug: ContentCollectionSlug): {
  afterChange: CollectionAfterChangeHook[]
  afterDelete: CollectionAfterDeleteHook[]
} {
  return {
    afterChange: [
      ({ doc, req }) => {
        revalidateContent(tagsForChange(slug), req)
        return doc
      },
    ],
    afterDelete: [
      ({ doc, req }) => {
        revalidateContent(tagsForDelete(slug), req)
        return doc
      },
    ],
  }
}

/** Global afterChange 훅 */
export function revalidateGlobalHook(
  slug: ContentGlobalSlug,
): GlobalAfterChangeHook {
  return ({ doc, req }) => {
    revalidateContent(tagsForChange(slug), req)
    return doc
  }
}
