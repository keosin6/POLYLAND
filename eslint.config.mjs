import { defineConfig, globalIgnores } from "eslint/config";
import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

// 모듈 경계는 문서가 아니라 린트로 지킨다. 근거는 ARCHITECTURE.md 3절.
const forbid = (files, group, message) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] },
});

export default defineConfig([
  ...coreWebVitals,
  ...typescript,
  forbid(
    ["src/games/*/core.ts", "src/games/sdk/**/*.ts"],
    ["react", "react-dom", "next/*", "three", "@/db/*", "@/db", "@/modules/*", "@/world/*", "@/ui/*", "@/app/*"],
    "게임 코어와 SDK는 서버와 브라우저에서 똑같이 실행되는 순수 코드여야 합니다.",
  ),
  forbid(
    ["src/world/**/*.{ts,tsx}", "src/ui/**/*.{ts,tsx}", "src/games/*/View.tsx"],
    ["@/db/*", "@/db"],
    "화면 코드는 DB에 직접 접근하지 않습니다. src/modules의 서비스를 거치세요.",
  ),
  forbid(["src/app/**/*.{ts,tsx}"], ["next/link"], "@/ui/Link를 쓰세요. 미리 읽기를 꺼서 서버 요청을 줄입니다."),
  globalIgnores([".next/**", "node_modules/**", "next-env.d.ts", "drizzle/**", "playwright-report/**", "test-results/**"]),
]);
