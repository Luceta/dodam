import path from "node:path";

import { defineConfig } from "vitest/config";

// 순수 함수 단위 테스트(진료 상태 계산, 접수 보호 모듈 등). 화면 동작은 Playwright MCP 로 확인한다.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // server-only 는 클라이언트 번들 차단용이라 테스트(node)에서는 빈 모듈로 둔다
      "server-only": path.resolve(
        import.meta.dirname,
        "node_modules/server-only/empty.js",
      ),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
