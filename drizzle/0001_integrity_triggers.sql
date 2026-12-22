-- 포인트 원장과 감사 기록은 추가만 허용한다. 잘못된 지급은 반대 거래로 바로잡는다.
CREATE FUNCTION forbid_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = 'restrict_violation';
END;
$$;--> statement-breakpoint
CREATE TRIGGER point_transactions_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON point_transactions
  FOR EACH STATEMENT EXECUTE FUNCTION forbid_mutation();--> statement-breakpoint
CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_logs
  FOR EACH STATEMENT EXECUTE FUNCTION forbid_mutation();--> statement-breakpoint

-- 끝난 게임 기록은 고칠 수 없다. 부정 기록은 verified -> revoked 전환만 허용한다.
CREATE FUNCTION protect_finished_run() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status = 'active' THEN
    IF (NEW.user_id, NEW.game_id, NEW.mode, NEW.ruleset_version, NEW.seed, NEW.started_at)
       IS DISTINCT FROM (OLD.user_id, OLD.game_id, OLD.mode, OLD.ruleset_version, OLD.seed, OLD.started_at) THEN
      RAISE EXCEPTION 'run identity is immutable' USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.status = 'verified' AND NEW.status = 'revoked'
     AND to_jsonb(NEW) - 'status' - 'reject_reason' = to_jsonb(OLD) - 'status' - 'reject_reason' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'finished run is immutable' USING ERRCODE = 'restrict_violation';
END;
$$;--> statement-breakpoint
CREATE TRIGGER game_runs_protect_finished BEFORE UPDATE ON game_runs
  FOR EACH ROW EXECUTE FUNCTION protect_finished_run();
