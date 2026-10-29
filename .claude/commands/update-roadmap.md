---
description: '저장소에서 확인한 완료 작업만 docs/ROADMAP.md에 체크하고 다음 우선순위를 옮깁니다'
allowed-tools:
  [
    'Read',
    'Edit',
    'Bash(git log:*)',
    'Bash(git status:*)',
    'Bash(git diff:*)',
    'Bash(ls:*)',
    'Bash(pnpm exec tsc --noEmit)',
    'Bash(pnpm lint)',
    'Bash(pnpm check:tokens)',
  ]
---

# Claude 명령어: Update Roadmap

`docs/ROADMAP.md`의 완료된 Task를 저장소에서 확인한 뒤 체크 표시로 갱신합니다. ROADMAP "개발 워크플로우 4. 로드맵 업데이트"를 매번 같은 절차로 실행하기 위한 명령어입니다.

## 사용법

```text
/update-roadmap            # [ ] 항목이 남은 Task 전체 점검
/update-roadmap 005        # Task 005만 점검
/update-roadmap 005 006    # 지정한 Task만 점검
```

## 프로세스

1. `docs/ROADMAP.md`를 읽고 점검 대상 Task를 정합니다. 인자가 없으면 `[ ]` 항목이 있는 Task 전체입니다.
2. 대상의 `[ ]` 항목을 하나씩 **저장소에서 직접 확인**합니다.
   - 항목에 적힌 파일·함수·라우트가 실제로 있는지 `ls`, `Read`로 확인합니다.
   - `git log`로 해당 Task 커밋이 있는지 확인합니다.
   - 항목에 검증 명령이 있으면 실행합니다: `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm check:tokens`.
3. 확인된 항목만 `- [ ]` → `- ✅`로 바꿉니다(`[x]`는 쓰지 않습니다).
   - Playwright MCP 테스트 항목은 이번 세션에서 실행 결과를 본 경우에만 체크합니다.
   - 확인하지 못한 항목은 체크하지 않고 이유를 보고합니다.
4. Task의 항목이 모두 `✅`이면 제목 끝에 초록색 체크 `✅ - 완료`를 붙입니다. Task마다 제목 바로 옆에 붙이고, 색이 다른 `✔`·`☑`·`✓`는 쓰지 않습니다.
   - 한두 줄 `결과:`만 남기고, 상세 근거는 별도 문서 링크로 연결합니다.
   - Phase의 Task가 모두 완료되면 Phase 제목에도 `✅ - 완료`를 붙입니다.
5. `- 우선순위` 표시를 완료한 Task에서 지우고, 선행 Task가 모두 완료된 다음 Task 중 문서 순서상 첫 번째에 옮깁니다.
6. 변경한 내용을 요약해 보고합니다: 체크한 항목, 체크하지 못한 항목과 이유, 새 우선순위 Task.

## 규칙

- 완료 표시는 항상 초록색 체크 `✅` 하나로 통일합니다(기존 `ROADMAP.md`의 Task 001~004 표기와 같습니다).
- 로드맵에는 현재 기준의 작업 계획과 상태만 적고, 변경 이력·날짜·경과는 적지 않습니다.
- 저장소에서 확인하지 못한 내용은 추측으로 체크하지 않습니다. 근거가 없으면 "모름"으로 보고합니다.
- PRD 22장 "확인 필요 n번" 표기와 Task의 PRD·선행 정보는 수정하지 않습니다.
- `ROADMAP.md`와 PRD가 다르면 PRD가 우선이며, 어긋남은 수정하지 않고 보고만 합니다.
- 커밋·푸시는 하지 않습니다. 갱신 후 멈추고 다음 지시를 기다립니다. 커밋은 브랜치에서 별도로 진행합니다.
