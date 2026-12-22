"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { lookFromItems, STARTER_BASICS, STARTER_HAIR, STARTER_HAT, STARTER_OUTFITS, type StarterItem } from "@/modules/avatar/catalog";
import { checkNickname } from "@/modules/profile/nickname";
import { AvatarPreview } from "@/ui/AvatarPreview";
import ui from "@/ui/controls.module.css";
import { submitWelcome } from "./actions";
import styles from "./welcome.module.css";

export function WelcomeForm() {
  const [serverError, submit, pending] = useActionState(submitWelcome, null);
  const [localError, setLocalError] = useState<string | null>(null);
  // 값의 원본은 폼이다. 스크립트가 준비되기 전에 입력한 내용도 지워지지 않는다. 이 상태는 미리보기에만 쓴다.
  const [preview, setPreview] = useState({ nickname: "", hair: STARTER_HAIR[0].id, outfit: STARTER_OUTFITS[0].id, hat: true });
  const { nickname, hair, outfit, hat } = preview;

  const syncPreview = (event: FormEvent<HTMLFormElement>) => {
    const data = new FormData(event.currentTarget);
    setPreview({ nickname: String(data.get("nickname")), hair: String(data.get("hair")), outfit: String(data.get("outfit")), hat: data.has("hat") });
  };

  const wear = (h: string, o: string, cap: boolean) => lookFromItems([...STARTER_BASICS.filter((i) => cap || i !== STARTER_HAT).map((i) => i.id), h, o]);
  const error = localError ?? serverError;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const checked = checkNickname(String(data.get("nickname")));
    setLocalError(checked.ok ? null : checked.message);
    // action에 맡기면 오류가 났을 때 고른 값이 초기화되므로 직접 보낸다. action은 스크립트 없이 제출할 때 쓰인다.
    if (checked.ok) startTransition(() => submit(data));
  };

  const options = (legend: string, name: string, items: readonly StarterItem[], look: (id: string) => ReturnType<typeof wear>) => (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      <div className={styles.options}>
        {items.map((item, i) => (
          <label key={item.id} className={styles.option}>
            <input type="radio" name={name} value={item.id} defaultChecked={i === 0} />
            <AvatarPreview look={look(item.id)} scale={2} />
            <span>{item.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <main className={styles.page}>
      <div className={styles.stage}>
        <AvatarPreview look={wear(hair, outfit, hat)} scale={8} animated />
        <p className={styles.plate}>{nickname.trim() || "이름을 정해 주세요"}</p>
      </div>
      <form className={styles.form} action={submit} onChange={syncPreview} onSubmit={onSubmit} noValidate>
        <h1>광장에서 쓸 모습을 정해요</h1>
        <label className={styles.nickname}>
          <span>닉네임</span>
          <input name="nickname" autoComplete="off" maxLength={24} aria-invalid={!!error} aria-describedby="nickname-help" />
          <small id="nickname-help">한글, 영문, 숫자, 밑줄로 2~12자. 지금은 나중에 바꿀 수 없어요.</small>
        </label>
        {options("머리", "hair", STARTER_HAIR, (id) => wear(id, outfit, false))}
        {options("옷", "outfit", STARTER_OUTFITS, (id) => wear(hair, id, false))}
        <label className={styles.check}>
          <input type="checkbox" name="hat" defaultChecked />
          순찰모 쓰기
        </label>
        {error && <p className={ui.error} role="alert">{error}</p>}
        <button className={ui.primary} disabled={pending}>{pending ? "문을 여는 중" : "광장으로 들어가기"}</button>
      </form>
    </main>
  );
}
