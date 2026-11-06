// 시도 횟수 세기의 공통 규칙(PRD 13-1, 값은 policy.ts 잠정). DB 쪽(access.ts)은 같은 규칙을
// 한 번의 원자적 SQL(INSERT … ON CONFLICT … RETURNING)로 실행하고, 테스트의 메모리 저장소는 nextCounter 를 쓴다.
// 병렬 요청이 같은 횟수를 읽지 않도록 "확인하기 전에 먼저 한 번 센다(예약)".
//
// - lock: 한도에 이르면 minutes 동안 잠근다. 잠긴 동안의 시도는 한도를 넘어 계속 세어지고 막힌다.
//   잠금이 풀린 뒤 첫 시도는 1부터 다시 센다. 성공하면 reset 으로 0 이 된다.
// - window: windowStartedAt 부터 minutes 안의 횟수를 센다. 창이 지나면 1부터 다시 센다.

export type CounterRule = {
  kind: "lock" | "window"
  /** 허용하는 횟수(이 횟수까지는 확인한다) */
  limit: number
  minutes: number
}

export type CounterRow = {
  count: number
  windowStartedAt: Date
  lockedUntil: Date | null
}

export type CounterStore = {
  /** 횟수를 하나 늘리고 늘린 뒤의 상태를 돌려준다. 원자적이어야 한다 */
  increment: (key: string, now: Date, rule: CounterRule) => Promise<CounterRow>
  /** 그 키의 횟수를 0 으로, 잠금을 푼다(행이 없으면 아무것도 하지 않는다) */
  reset: (key: string, now: Date) => Promise<void>
}

const addMinutes = (date: Date, minutes: number) =>
  new Date(date.getTime() + minutes * 60_000)

/** 이번 시도가 허용되는지: 늘린 뒤 횟수가 한도 이하 */
export const isAllowed = (row: CounterRow, rule: CounterRule) =>
  row.count <= rule.limit

/** 이번 시도로 잠금이 걸렸거나 이미 잠겨 있는지(lock 규칙만) */
export const isLocked = (row: CounterRow, now: Date) =>
  row.lockedUntil !== null && row.lockedUntil > now

/** 한 번 셀 때의 다음 상태. access.ts 의 SQL 과 같은 규칙이다 */
export function nextCounter(
  previous: CounterRow | undefined,
  now: Date,
  rule: CounterRule,
): CounterRow {
  if (rule.kind === "window") {
    const expired =
      !previous || previous.windowStartedAt <= addMinutes(now, -rule.minutes)
    const count = expired ? 1 : previous.count + 1
    return {
      count,
      windowStartedAt: expired ? now : previous.windowStartedAt,
      lockedUntil: null,
    }
  }
  const lockExpired =
    previous?.lockedUntil != null && previous.lockedUntil <= now
  const stillLocked =
    previous?.lockedUntil != null && previous.lockedUntil > now
  const count = !previous || lockExpired ? 1 : previous.count + 1
  return {
    count,
    windowStartedAt: !previous || lockExpired ? now : previous.windowStartedAt,
    lockedUntil: stillLocked
      ? previous.lockedUntil
      : count >= rule.limit
        ? addMinutes(now, rule.minutes)
        : null,
  }
}

/** 테스트용 메모리 저장소. 읽기·쓰기 사이에 await 이 없어 원자적이다 */
export function memoryCounterStore() {
  const rows = new Map<string, CounterRow>()
  const store: CounterStore = {
    increment: async (key, now, rule) => {
      const next = nextCounter(rows.get(key), now, rule)
      rows.set(key, next)
      return next
    },
    reset: async (key, now) => {
      if (rows.has(key)) {
        rows.set(key, { count: 0, windowStartedAt: now, lockedUntil: null })
      }
    },
  }
  return { store, rows }
}
