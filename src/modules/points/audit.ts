import { sql } from "drizzle-orm";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";

export interface AuditProblem { check: string; subject: string; expected: number; actual: number }
export interface AuditReport { problems: AuditProblem[]; issued: number; spent: number; held: number }

// 각 검사는 어긋난 행만 돌려준다. 정상이라면 결과가 없다.
const CHECKS = sql`
  select '잔액과 원장 합계' as check, a.user_id::text as subject, coalesce(sum(t.amount), 0)::float8 as expected, a.balance::float8 as actual
    from point_accounts a left join point_transactions t on t.user_id = a.user_id
    group by a.user_id having a.balance <> coalesce(sum(t.amount), 0)
  union all
  select '거래 뒤 잔액', id::text, running::float8, balance_after::float8
    from (select id, balance_after, sum(amount) over (partition by user_id order by id) as running from point_transactions) s
    where running <> balance_after
  union all
  select '게임 보상과 판', coalesce(r.id::text, t.idempotency_key), coalesce(r.reward, 0)::float8, coalesce(t.amount, 0)::float8
    from (select * from game_runs where reward > 0) r
    full join (select * from point_transactions where reason = 'game_reward') t on t.idempotency_key = 'run:' || r.id
    where coalesce(r.reward, 0) <> coalesce(t.amount, 0) or r.user_id <> t.user_id
  union all
  select '미션 보상과 달성 기록', coalesce(t.idempotency_key, m.key), (m.key is not null)::int::float8, (t.id is not null)::int::float8
    from (select 'mission:' || user_id || ':' || mission_id || ':' || period_key as key from mission_progress where claimed_at is not null) m
    full join (select * from point_transactions where reason = 'mission_reward') t on t.idempotency_key = m.key
    where t.id is null or m.key is null
  union all
  select '업적 보상과 달성 기록', 'achievement:' || u.user_id || ':' || u.achievement_id, 1, 0
    from user_achievements u join achievements a on a.id = u.achievement_id and a.reward_points > 0
    left join point_transactions t on t.idempotency_key = 'achievement:' || u.user_id || ':' || u.achievement_id where t.id is null
  union all
  select '도박장 내역과 원장', coalesce(r.id, t.id), coalesce(r.bet, 0)::float8 - coalesce(r.payout, 0), coalesce(t.net, 0)::float8
    from (select id::text, user_id, bet, payout from casino_rounds where bet > 0) r
    full join (select split_part(idempotency_key, ':', 2) as id, min(user_id::text) as user_id, count(distinct user_id) as people, -sum(amount) as net from point_transactions where reason in ('bet', 'payout') group by 1) t on t.id = r.id
    where r.bet - coalesce(r.payout, 0) is distinct from t.net or r.user_id::text <> t.user_id or t.people <> 1
  union all
  select '경찰 벌금과 원장', coalesce(r.id::text, t.idempotency_key), coalesce(r.fine, 0)::float8, coalesce(-t.amount, 0)::float8
    from (select * from casino_raids where fine > 0) r full join (select * from point_transactions where reason = 'fine') t on t.idempotency_key = 'fine:' || r.id
    where coalesce(r.fine, 0) <> coalesce(-t.amount, 0) or r.user_id <> t.user_id
  union all
  select '탁자의 칩', 'casino', coalesce(b.held, 0)::float8, coalesce(c.chips, 0)::float8
    from (select sum(bet - coalesce(payout, 0)) as held from casino_rounds where bet > 0 and game in ('seotda', 'poker')) b, (select sum(chips) as chips from casino_tables) c
    where coalesce(b.held, 0) <> coalesce(c.chips, 0)
  union all
  select '대결에 건 포인트', 'duel', coalesce(b.held, 0)::float8, coalesce(d.held, 0)::float8
    from (select sum(bet - coalesce(payout, 0)) as held from casino_rounds where game = 'duel') b, (select sum(stake * 2) as held from duels where phase = 'play') d
    where coalesce(b.held, 0) <> coalesce(d.held, 0)
  union all
  select '구매 내역과 차감', coalesce(p.id::text, t.idempotency_key), coalesce(p.price, 0)::float8, coalesce(-t.amount, 0)::float8
    from purchases p full join (select * from point_transactions where reason = 'purchase') t on t.id = p.transaction_id
    where coalesce(p.price, 0) <> coalesce(-t.amount, 0) or p.user_id <> t.user_id
  union all
  select '판매 수량과 구매 내역', i.id, count(p.id)::float8, i.stock_sold::float8
    from items i left join purchases p on p.item_id = i.id
    group by i.id having i.stock_sold <> count(p.id)
  union all
  select '구매했지만 받지 못한 아이템', p.id::text, 1, 0
    from purchases p left join user_items u on u.user_id = p.user_id and u.item_id = p.item_id where u.item_id is null
  union all
  select '상자 내역과 차감', coalesce(b.id::text, t.idempotency_key), coalesce(b.price, 0)::float8, coalesce(-t.amount, 0)::float8
    from box_opens b full join (select * from point_transactions where reason = 'box') t on t.id = b.transaction_id
    where coalesce(b.price, 0) <> coalesce(-t.amount, 0) or b.user_id <> t.user_id
  union all
  select '출석 기록과 보상', coalesce(d.user_id || ':' || d.day, t.idempotency_key), coalesce(d.reward, 0)::float8, coalesce(t.amount, 0)::float8
    from attendance d full join (select * from point_transactions where reason = 'attendance') t on t.id = d.transaction_id
    where coalesce(d.reward, 0) <> coalesce(t.amount, 0) or d.user_id <> t.user_id
  union all
  select '이벤트 보상과 원장', coalesce(e.user_id || ':' || e.event_id || ':' || e.mission_id, t.idempotency_key), coalesce(e.points, 0)::float8, coalesce(t.amount, 0)::float8
    from event_rewards e full join (select * from point_transactions where reason = 'event') t on t.id = e.transaction_id
    where coalesce(e.points, 0) <> coalesce(t.amount, 0) or e.user_id <> t.user_id
  union all
  select '심부름 기록과 보상', coalesce(e.user_id || ':' || e.day || ':' || e.slot, t.idempotency_key), coalesce(e.reward, 0)::float8, coalesce(t.amount, 0)::float8
    from (select * from folk_errands where transaction_id is not null) e full join (select * from point_transactions where reason = 'errand') t on t.id = e.transaction_id
    where coalesce(e.reward, 0) <> coalesce(t.amount, 0) or e.user_id <> t.user_id
  union all
  select '선물에 쓴 포인트', coalesce(b.user_id, t.user_id)::text, coalesce(b.spent, 0)::float8, coalesce(t.spent, 0)::float8
    from (select user_id, sum(spent) as spent from folk_bonds group by 1) b full join (select user_id, -sum(amount) as spent from point_transactions where reason = 'gift' group by 1) t on t.user_id = b.user_id
    where coalesce(b.spent, 0) <> coalesce(t.spent, 0)
  union all
  select '운영실에서 보낸 포인트', coalesce(g.id::text, t.id), coalesce(g.amount * g.people, 0)::float8, coalesce(t.total, 0)::float8
    from point_grants g full join (select split_part(idempotency_key, ':', 2) as id, sum(amount) as total, count(*) as people from point_transactions where reason = 'admin_adjust' and idempotency_key like 'grant:%' group by 1) t on t.id = g.id::text
    where coalesce(g.amount * g.people, 0) <> coalesce(t.total, 0) or g.people <> t.people
  union all
  select '상자에서 나왔지만 받지 못한 아이템', b.id::text, 1, 0
    from box_opens b left join user_items u on u.user_id = b.user_id and u.item_id = b.item_id where u.item_id is null`;

/** 원장과 파생 값이 서로 맞는지 확인한다. 읽기만 하며, 한 시점의 스냅샷에서 계산한다. */
export async function auditPoints(db: Db): Promise<AuditReport> {
  return db.transaction(async (tx) => {
    const problems = await queryRows<AuditProblem>(tx, CHECKS);
    const [totals] = await queryRows<Omit<AuditReport, "problems">>(tx, sql`
      select coalesce(sum(amount) filter (where amount > 0), 0)::float8 as issued,
             coalesce(-sum(amount) filter (where amount < 0), 0)::float8 as spent,
             (select coalesce(sum(balance), 0) from point_accounts)::float8 as held
      from point_transactions`);
    return { problems, ...totals! };
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}
