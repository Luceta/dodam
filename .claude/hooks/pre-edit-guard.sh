#!/usr/bin/env bash
# PreToolUse(Read|Edit|Write): 덮어써지는 폴더와 .env 를 지킨다.
input=$(cat)
tool=$(echo "$input" | jq -r '.tool_name // ""')
f=$(echo "$input" | jq -r '.tool_input.file_path // ""')
name=$(basename "$f")

# .env 는 읽기·쓰기 모두 차단 (.env.example 은 허용)
if [[ "$name" =~ ^\.env(\..+)?$ && "$name" != ".env.example" ]]; then
  echo "차단: $name 에는 비밀값이 있습니다. 변수 이름은 .env.example 에서 확인하세요." >&2
  exit 2
fi

[[ "$tool" == "Read" ]] && exit 0

# shadcn 이 덮어쓰는 폴더 — src/app → app 이동 후에도 맞도록 폴더 이름만 본다
if [[ "$f" == */components/ui/* ]]; then
  echo "차단: components/ui/ 는 'shadcn add' 가 덮어씁니다. components/site/ 에 래퍼를 만들어 보정하세요 (예: components/site/button.tsx)." >&2
  exit 2
fi

# Payload 가 생성한 파일 — custom.scss 만 직접 수정 대상
if [[ "$f" == */\(payload\)/* && "$name" != "custom.scss" ]]; then
  echo "차단: (payload) 폴더는 Payload 가 생성·관리합니다. 관리자 스타일은 custom.scss, 설정은 payload.config.ts 에서 바꾸세요." >&2
  exit 2
fi

exit 0
