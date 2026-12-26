"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { hairColorOf, STARTER_BASICS, STARTER_HAIR, STARTER_HAIR_GROUPS, STARTER_HAT, STARTER_OUTFITS, withHairColor, type CatalogItem } from "@/modules/avatar/catalog";
import { AvatarPreview } from "@/ui/AvatarPreview";
import { ColorPicker } from "@/ui/ColorPicker";
import { TurnableAvatar } from "@/ui/TurnableAvatar";
import ui from "@/ui/controls.module.css";
import { submitWelcome } from "./actions";
import styles from "./welcome.module.css";

export function WelcomeForm({ nickname }: { nickname: string }) {
  const [error, submit, pending] = useActionState(submitWelcome, null);
  // 값의 원본은 폼이다. 스크립트가 준비되기 전에 고른 것도 지워지지 않는다. 이 상태는 미리보기에만 쓴다.
  const [preview, setPreview] = useState({ hair: STARTER_HAIR[0]!.id, outfit: STARTER_OUTFITS[0].id, hat: true });
  const { hair, outfit, hat } = preview;
  // 정하기 전에는 머리 모양의 원래 색을 따라간다.
  const [color, setColor] = useState<string | null>(null);

  const syncPreview = (event: FormEvent<HTMLFormElement>) => {
    const data = new FormData(event.currentTarget);
    setPreview({ hair: String(data.get("hair")), outfit: String(data.get("outfit")), hat: data.has("hat") });
  };

  const wear = (h: string, o: string, cap: boolean) => withHairColor([...STARTER_BASICS.filter((i) => cap || i !== STARTER_HAT).map((i) => i.id), h, o], color);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    // action에 맡기면 오류가 났을 때 고른 값이 초기화되므로 직접 보낸다. action은 스크립트 없이 제출할 때 쓰인다.
    startTransition(() => submit(data));
  };

  const options = (legend: string, name: string, groups: readonly { title?: string; items: readonly CatalogItem[] }[], look: (id: string) => string[]) => (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      {groups.map(({ title, items }, g) => [
        title && <p key={`${g}-title`} className={styles.sub}>{title}</p>,
        <div key={g} className={styles.options}>
        {items.map((item, i) => (
          <label key={item.id} className={styles.option}>
            <input type="radio" name={name} value={item.id} defaultChecked={g + i === 0} />
            <AvatarPreview items={look(item.id)} scale={3} />
            <span>{item.name}</span>
          </label>
        ))}
        </div>,
      ])}
    </fieldset>
  );

  return (
    <main className={styles.page}>
      <div className={styles.stage}>
        <TurnableAvatar items={wear(hair, outfit, hat)} scale={9} />
        <p className={styles.plate}>{nickname}</p>
      </div>
      <form className={styles.form} action={submit} onChange={syncPreview} onSubmit={onSubmit} noValidate>
        <h1>광장에서 쓸 모습을 정해요</h1>
        {options("머리", "hair", STARTER_HAIR_GROUPS, (id) => wear(id, outfit, false))}
        <ColorPicker label="머리색" name="hairColor" value={color ?? hairColorOf([hair])} onChange={setColor} />
        {options("옷", "outfit", [{ items: STARTER_OUTFITS }], (id) => wear(hair, id, false))}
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
