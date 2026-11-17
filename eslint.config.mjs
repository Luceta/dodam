import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // 포맷은 prettier 가 맡는다 — 충돌하는 스타일 규칙을 끄므로 맨 뒤에 둔다
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Netlify CLI 로컬 빌드 결과(netlify build·serve)
    ".netlify/**",
    // Payload 가 생성하는 파일
    "src/payload-types.ts",
    "src/app/(payload)/**",
  ]),
]);

export default eslintConfig;
