import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { BUY_IN, findTable, STAKE, tableGroup } from "@/modules/casino/config";
import { PICK_MS } from "@/modules/casino/table";
import { playTable } from "@/modules/casino/tables";
import { BackLink, type From } from "@/ui/BackLink";
import { SectionPage } from "@/ui/SectionPage";
import styles from "../../casino.module.css";
import { Table } from "./Table";

type Props = { params: Promise<{ id: string }>; searchParams: From };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: findTable((await params).id)?.title ?? "도박장" };
}

export default async function TablePage({ params, searchParams }: Props) {
  const table = findTable((await params).id);
  if (!table) notFound();
  const user = await requireUser();
  const view = await playTable(getDb(), { id: user.id, nickname: user.nickname! }, table.id, { kind: "look" });
  return (
    <SectionPage chat href="/casino" title={table.title} summary={tableGroup(table.group).tagline} icon={table.group}>
      <BackLink from={searchParams} home="/casino" list={`/casino#${table.group}`} at={table.group} title="도박장" className={styles.back} />
      <Table id={table.id} real={table.real} start={view} />
      <details className={styles.rules}>
        <summary>규칙과 족보</summary>
        <ul>
          <li>{table.real ? `${BUY_IN}포인트를 칩 ${BUY_IN}개로 바꿔 앉아요. 일어나면 남은 칩을 포인트로 돌려받아요.` : `연습용 칩 ${BUY_IN}개로 앉아요. 사람이 셋보다 적으면 컴퓨터가 함께해요.`}</li>
          <li>차례마다 25초가 있고, 세 번 연달아 놓치거나 1분 넘게 자리를 비우면 일어나요.</li>
          {table.game === "seotda" ? <>
            {table.group === "seotda3" ? <>
              <li>칩 {STAKE}개를 내고 두 장씩 받아 한 바퀴 걸어요. 한 장을 더 받아 또 한 바퀴 걸고, 세 장 가운데 두 장을 골라 겨뤄요.</li>
              <li>고르는 시간은 {PICK_MS / 1000}초예요. 고르지 않으면 가장 센 두 장으로 겨뤄요. 땡잡이, 암행어사, 구사를 노리려면 직접 골라야 해요.</li>
            </> : <li>두 장씩 받고 칩 {STAKE}개를 내고 시작해요. 한 바퀴 걸고 나서 패를 겨뤄요.</li>}
            <li><b>높은 순서:</b> 38광땡, 18·13광땡, 장땡부터 1땡, 알리(1·2), 독사(1·4), 구삥(1·9), 장삥(1·10), 장사(4·10), 세륙(4·6), 갑오(9끗)부터 망통(0끗)</li>
            <li><b>암행어사</b>(4·7 앞장)는 13·18광땡을, <b>땡잡이</b>(3·7 앞장)는 1땡부터 9땡까지를 이겨요.</li>
            <li><b>구사</b>(4·9)는 가장 센 패가 알리 이하일 때, 앞장 둘의 <b>멍텅구리구사</b>는 9땡 이하일 때 패를 새로 받아요. 걸린 칩은 그대로 두고 살아 있는 사람만 다시 겨뤄요.</li>
          </> : <>
            <li>내 카드 두 장과 가운데 다섯 장으로 가장 좋은 다섯 장을 만들어요. 블라인드는 1과 {STAKE}예요.</li>
            <li><b>높은 순서:</b> 스트레이트 플러시, 포카드, 풀하우스, 플러시, 스트레이트, 트리플, 투 페어, 원 페어, 하이 카드</li>
          </>}
        </ul>
      </details>
    </SectionPage>
  );
}
