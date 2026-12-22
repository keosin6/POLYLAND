import { getAuth } from "@/modules/auth/auth";

/** 쓰는 경로만 연다. 인증 라이브러리가 기본 제공하는 정보 수정, 토큰 조회, 계정 연결은 막혀 있다. */
const ALLOWED = new Set(["POST /api/auth/sign-in/social", "GET /api/auth/callback/discord", "POST /api/auth/sign-out"]);

async function handle(request: Request) {
  if (!ALLOWED.has(`${request.method} ${new URL(request.url).pathname}`)) return new Response(null, { status: 404 });
  return getAuth().handler(request);
}

export { handle as GET, handle as POST };
