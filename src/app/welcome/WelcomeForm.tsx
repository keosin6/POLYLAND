"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { STARTER_BASICS, STARTER_HAIR, STARTER_HAT, STARTER_OUTFITS, type CatalogItem } from "@/modules/avatar/catalog";
import { AvatarPreview } from "@/ui/AvatarPreview";
import ui from "@/ui/controls.module.css";
import { submitWelcome } from "./actions";
import styles from "./welcome.module.css";

export function WelcomeForm({ nickname }: { nickname: string }) {
  const [error, submit, pending] = useActionState(submitWelcome, null);
  // 값의 원본은 폼이다. 스크립트가 준비되기 전에 고른 것도 지워지지 않는다. 이 상태는 미리보기에만 쓴다.
  const [preview, setPreview] = useState({ hair: STARTER_HAIR[0].id, outfit: STARTER_OUTFITS[0].id, hat: true });
  const { hair, outfit, hat } = preview;

  const syncPreview = (event: FormEvent<HTMLFormElement>) => {
    const data = new FormData(event.currentTarget);
    setPreview({ hair: String(data.get("hair")), outfit: String(data.get("outfit")), hat: data.has("hat") });
  };

  const wear = (h: string, o: string, cap: boolean) => [...STARTER_BASICS.filter((i) => cap || i !== STARTER_HAT).map((i) => i.id), h, o];

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    // action에 맡기면 오류가 났을 때 고른 값이 초기화되므로 직접 보낸다. action은 스크립트 없이 제출할 때 쓰인다.
    startTransition(() => submit(data));
  };

  const options = (legend: string, name: string, items: readonly CatalogItem[], look: (id: string) => string[]) => (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      <div className={styles.options}>
        {items.map((item, i) => (
          <label key={item.id} className={styles.option}>
            <input type="radio" name={name} value={item.id} defaultChecked={i === 0} />
            <AvatarPreview items={look(item.id)} scale={2} />
            <span>{item.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <main className={styles.page}>
      <div className={styles.stage}>
        <AvatarPreview items={wear(hair, outfit, hat)} scale={8} animated />
        <p className={styles.plate}>{nickname}</p>
      </div>
      <form className={styles.form} action={submit} onChange={syncPreview} onSubmit={onSubmit} noValidate>
        <h1>광장에서 쓸 모습을 정해요</h1>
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
