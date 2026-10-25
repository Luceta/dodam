#!/usr/bin/env bash
# PreToolUse(Bash): 되돌릴 수 없는 DB 명령과 .env 노출을 막는다.
# exit 2 → 명령을 실행하지 않고 stderr 를 Claude 에게 돌려준다.
cmd=$(jq -r '.tool_input.command // ""')

# Payload + Neon(Postgres) 에서 데이터를 지우거나 초기화하는 명령
db_danger='drop[[:space:]]+(table|schema|database)|truncate[[:space:]]|payload[[:space:]]+migrate:(fresh|reset|down)|neonctl[[:space:]]+(branches?|projects?|databases?)[[:space:]]+delete|drizzle-kit[[:space:]]+push.*--force'

# 프로젝트별로 더 막고 싶은 패턴 (정규식, | 로 구분)
# TODO(human): 추가로 차단할 명령 패턴을 정하세요
extra_danger=''

if echo "$cmd" | grep -qiE "$db_danger${extra_danger:+|$extra_danger}"; then
  echo "차단: 데이터를 지우거나 초기화하는 명령입니다. 개발용 Neon 브랜치인지 확인한 뒤 사용자가 직접 실행하세요." >&2
  exit 2
fi

# .env 내용 출력·커밋 차단 (.env.example 은 허용)
if echo "$cmd" | grep -qE '(cat|less|more|head|tail|bat|grep|source|git[[:space:]]+add)[^|;&]*\.env(\.[a-z]+)?([[:space:]]|$)' \
  && ! echo "$cmd" | grep -qE '\.env\.example'; then
  echo "차단: .env 파일에는 DB 주소와 비밀값이 있습니다. 필요한 변수 이름은 .env.example 을 보세요." >&2
  exit 2
fi

exit 0
