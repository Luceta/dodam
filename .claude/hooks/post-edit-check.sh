#!/usr/bin/env bash
# PostToolUse(Edit|Write): 이미 쓴 파일을 검사해 Claude 에게 고칠 점을 알려 준다.
# exit 2 → stderr 가 Claude 에게 전달되어 같은 작업 안에서 고친다.
f=$(jq -r '.tool_response.filePath // .tool_input.file_path // ""')
[[ -f "$f" ]] || exit 0
problems=()

if [[ "$f" =~ \.(ts|tsx)$ && "$f" == */src/* ]]; then
  # 1) 브라우저로 내려가는 코드에 서버 비밀값
  if grep -q '"use client"\|'"'use client'" "$f" \
    && grep -nE 'DATABASE_URL|PAYLOAD_SECRET|BLOB_READ_WRITE_TOKEN|postgres(ql)?://' "$f" >/dev/null; then
    problems+=("클라이언트 컴포넌트에 서버 비밀값(DATABASE_URL·PAYLOAD_SECRET·BLOB_READ_WRITE_TOKEN·DB 주소)이 있습니다. 서버 컴포넌트나 서버 액션으로 옮기세요.")
  fi

  # 2) 디자인 시스템 밖의 색 — theme-preview 는 비교 목적의 예외
  if [[ "$f" =~ \.tsx$ && "$f" != */theme-preview/* ]]; then
    hits=$(grep -nE '#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|\b(bg|text|border|ring|fill|stroke)-(zinc|gray|slate|neutral|stone|red|green|blue|black|white)(-[0-9]{2,3})?\b' "$f" | head -5)
    if [[ -n "$hits" ]]; then
      problems+=("하드코딩 색이 있습니다. docs/design-system 의 시맨틱 토큰(bg-background, text-foreground, bg-primary, bg-brand-accent 등)으로 바꾸세요:"$'\n'"$hits")
    fi
  fi
fi

# 3) Payload 컬렉션 변경 → 타입·importMap 재생성 안내 (차단하지 않음)
if [[ "$f" == */collections/* || "$f" == */payload.config.ts ]]; then
  echo '{"hookSpecificOutput":{"hookEventName":"PostToolUse","additionalContext":"Payload 스키마가 바뀌었습니다. 작업을 마치기 전에 pnpm payload generate:types 와 pnpm payload generate:importmap 을 실행하세요."}}'
fi

if (( ${#problems[@]} )); then
  printf '%s\n' "$f" "${problems[@]}" >&2
  exit 2
fi
exit 0
