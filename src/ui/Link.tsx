import NextLink from "next/link";
import type { ComponentProps } from "react";

/** 링크를 미리 읽지 않는다. 모든 화면이 요청 때 그려져서, 미리 읽으면 화면 하나를 열 때마다 서버를 수십 번 부르기 때문이다. */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
