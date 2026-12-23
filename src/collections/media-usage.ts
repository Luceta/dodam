import {
  APIError,
  type CollectionAfterChangeHook,
  type CollectionBeforeDeleteHook,
  type FlattenedField,
  type PayloadRequest,
} from 'payload'

import {
  revalidateContent,
  shouldSkipRevalidate,
  tagForSlug,
} from '../lib/content/revalidate'

// 사용 중인 사진 삭제 막기(PRD 19장 미디어, F026). media 를 가리키는 upload 필드를 설정에서 찾아 그 사진을 쓰는
// 문서가 있으면 삭제를 막고 쓰는 곳을 알려 준다. 필드 목록을 손으로 적지 않고 설정에서 찾으므로 나중에
// media 를 가리키는 필드(예: 인스타그램 소식 image)가 생겨도 이 파일을 고치지 않아도 된다.
// 찾지 않는 것: 본문(richText) 안에 넣은 사진, blocks 안 필드, 여러 컬렉션을 가리키는 upload, 버전 기록.
// 지금 media 를 가리키는 필드는 staff-members.photo, books.cover, banners.image, facility-gallery.zones.photos.photo,
// treatment-programs.items.photo 다.

const MEDIA_SLUG = 'media'
// 오류 문구에 이름을 몇 개까지 적을지. 나머지는 "외 N곳"으로 줄인다
const MAX_TITLES = 3

/** 필드 목록에서 target 컬렉션을 가리키는 upload 필드의 경로(이름 조각 배열)를 찾는다 */
export function findUploadPaths(
  fields: readonly FlattenedField[],
  target: string,
  parent: readonly string[] = [],
): string[][] {
  const paths: string[][] = []
  for (const field of fields) {
    if (field.type === 'upload') {
      if (field.relationTo === target) paths.push([...parent, field.name])
    } else if (
      field.type === 'array' ||
      field.type === 'group' ||
      field.type === 'tab'
    ) {
      paths.push(
        ...findUploadPaths(field.flattenedFields, target, [
          ...parent,
          field.name,
        ]),
      )
    }
  }
  return paths
}

function isSameId(value: unknown, id: number | string): boolean {
  if (value == null) return false
  // depth 0 이면 id 그대로, 채워 읽으면 { id } 문서다
  const valueId =
    typeof value === 'object' && 'id' in value
      ? (value as { id: unknown }).id
      : value
  return String(valueId) === String(id)
}

/** 문서 data 에서 경로를 따라가 id 와 같은 값의 개수를 센다(배열·hasMany 는 항목마다 센다) */
export function countReferences(
  data: unknown,
  path: readonly string[],
  id: number | string,
): number {
  if (Array.isArray(data)) {
    return data.reduce<number>(
      (sum, item) => sum + countReferences(item, path, id),
      0,
    )
  }
  if (path.length === 0) return isSameId(data, id) ? 1 : 0
  if (data == null || typeof data !== 'object') return 0
  const [head, ...rest] = path
  return countReferences((data as Record<string, unknown>)[head], rest, id)
}

export type MediaUsage = {
  /** 쓰는 곳 이름(컬렉션·Global 라벨) */
  label: string
  /** 쓰는 문서 제목(Global 이면 비어 있음) */
  titles: string[]
  /** 쓰는 문서 수(Global 이면 사진이 들어간 칸 수) */
  count: number
}

/** 삭제를 막을 때 보여 줄 한국어 문구 */
export function formatMediaInUseMessage(usages: readonly MediaUsage[]): string {
  const places = usages.map(({ label, titles, count }) => {
    if (titles.length === 0) return `${label}(${count}곳)`
    const shown = titles.slice(0, MAX_TITLES).join(', ')
    const rest = count - Math.min(titles.length, MAX_TITLES)
    return `${label}(${shown}${rest > 0 ? ` 외 ${rest}곳` : ''})`
  })
  return `이 사진은 ${places.join(', ')}에서 쓰고 있어 지울 수 없습니다. 그곳에서 사진을 바꾸거나 뺀 뒤 다시 지워 주세요.`
}

function labelText(label: unknown, fallback: string): string {
  return typeof label === 'string' && label ? label : fallback
}

function anyOf(paths: readonly string[][], id: number | string) {
  return { or: paths.map((path) => ({ [path.join('.')]: { equals: id } })) }
}

/** media id 를 쓰는 컬렉션 문서·Global 을 찾는다 */
export async function findMediaUsages(
  req: PayloadRequest,
  id: number | string,
): Promise<MediaUsage[]> {
  const { payload } = req
  const usages: MediaUsage[] = []

  for (const collection of payload.config.collections) {
    const paths = findUploadPaths(collection.flattenedFields, MEDIA_SLUG)
    if (paths.length === 0) continue
    // 확인용 조회라 사용자 권한과 상관없이 모두 본다. 같은 트랜잭션에서 읽도록 req 를 넘긴다
    const result = await payload.find({
      collection: collection.slug,
      where: anyOf(paths, id),
      depth: 0,
      limit: MAX_TITLES,
      overrideAccess: true,
      req,
    })
    if (result.totalDocs === 0) continue
    const titleField = collection.admin?.useAsTitle ?? 'id'
    usages.push({
      label: labelText(collection.labels?.singular, collection.slug),
      titles: result.docs.map((doc) =>
        String((doc as Record<string, unknown>)[titleField] ?? doc.id),
      ),
      count: result.totalDocs,
    })
  }

  for (const global of payload.config.globals) {
    const paths = findUploadPaths(global.flattenedFields, MEDIA_SLUG)
    if (paths.length === 0) continue
    const data = await payload.findGlobal({
      slug: global.slug,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const count = paths.reduce(
      (sum, path) => sum + countReferences(data, path, id),
      0,
    )
    if (count === 0) continue
    usages.push({
      label: labelText(global.label, global.slug),
      titles: [],
      count,
    })
  }

  return usages
}

export const preventDeleteWhenInUse: CollectionBeforeDeleteHook = async ({
  req,
  id,
}) => {
  const usages = await findMediaUsages(req, id)
  if (usages.length === 0) return
  // 409(충돌): 요청은 맞지만 지금 상태에서는 지울 수 없다. isPublic 이어야 문구가 화면·API 응답에 그대로 나간다
  throw new APIError(formatMediaInUseMessage(usages), 409, null, true)
}

/** media id 를 쓰는 컬렉션·Global 의 slug 목록(캐시 만료용). 쓰는 문서가 하나라도 있으면 그 slug 를 넣는다 */
export async function findMediaReferrerSlugs(
  req: PayloadRequest,
  id: number | string,
): Promise<string[]> {
  const { payload } = req
  const slugs: string[] = []
  for (const collection of payload.config.collections) {
    const paths = findUploadPaths(collection.flattenedFields, MEDIA_SLUG)
    if (paths.length === 0) continue
    const { totalDocs } = await payload.count({
      collection: collection.slug,
      where: anyOf(paths, id),
      overrideAccess: true,
      req,
    })
    if (totalDocs > 0) slugs.push(collection.slug)
  }
  for (const global of payload.config.globals) {
    const paths = findUploadPaths(global.flattenedFields, MEDIA_SLUG)
    if (paths.length === 0) continue
    const data = await payload.findGlobal({
      slug: global.slug,
      depth: 0,
      overrideAccess: true,
      req,
    })
    if (paths.some((path) => countReferences(data, path, id) > 0)) {
      slugs.push(global.slug)
    }
  }
  return slugs
}

// 사진을 바꾸면(파일 교체·설명 글 수정) 그 사진을 쓰는 화면의 캐시를 만료한다(PRD 19장 F028).
// 공개 화면 데이터는 사진 주소·설명 글을 문서 안에 담아 캐시하므로(types.ts StaticImage) 쓰는 쪽 태그를 만료해야 한다.
// 새로 올린 사진은 아직 쓰는 곳이 없고, 쓰는 중인 사진은 지울 수 없으므로(preventDeleteWhenInUse) 만들기·지우기는 만료할 태그가 없다.
export const revalidateMediaReferrers: CollectionAfterChangeHook = async ({
  doc,
  operation,
  req,
}) => {
  if (operation !== 'update' || shouldSkipRevalidate(req)) return doc
  const slugs = await findMediaReferrerSlugs(req, doc.id)
  const tags = slugs.flatMap((slug) => tagForSlug(slug) ?? [])
  revalidateContent(tags, req)
  return doc
}
