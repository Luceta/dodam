import { useEffect, useRef } from "react";

/**
 * 제출이 오류로 돌아오면 첫 오류 칸으로 포커스를 옮긴다(WCAG 3.3.1, Task 018).
 * 서버가 화면을 다시 그리면 포커스가 문서 맨 위로 빠져, 키보드·화면 낭독기 사용자가 무엇이 틀렸는지 찾아야 했다.
 * 오류 문구는 칸의 aria-describedby 로 이어져 있어 포커스가 가면 함께 읽힌다.
 * state 는 useActionState 가 제출마다 새로 주는 값이라, 같은 오류로 다시 돌아와도 다시 옮긴다.
 */
export function useFocusFirstError<T extends HTMLElement>(state: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);
  return ref;
}
