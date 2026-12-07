"use client";

import { Fragment, type ReactElement, useState } from "react";

import { FormErrorAlert } from "@/shared/ui/form-error-alert";
import { useDialogForm } from "@/shared/lib/use-dialog-form";
import { Checkbox } from "@avocado/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@avocado/ui/components/dialog";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@avocado/ui/components/field";
import { Input } from "@avocado/ui/components/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@avocado/ui/components/select";
import type { FormState } from "@/shared/lib/form";
import {
  GAME_CATEGORIES,
  GAME_CATEGORY_LABELS,
  GAME_DIFFICULTIES,
  GAME_DIFFICULTY_LABELS,
  type BoardGame,
} from "@/entities/game";
import { FormTextField } from "@/shared/ui/form-text-field";
import { DialogFormFooter } from "@/shared/ui/dialog-form-footer";
import { errorIdOf, fieldA11y } from "@/shared/lib/field-a11y";

// 난이도 선택지(값과 화면에 보일 이름).
const DIFFICULTY_ITEMS = GAME_DIFFICULTIES.map((d) => ({
  value: d,
  label: GAME_DIFFICULTY_LABELS[d],
}));

// 폼 값은 모두 문자열(또는 문자열 목록)입니다. 입력은 서버가 다시 검증합니다.
type FormValues = Record<string, string | string[]>;

// 등록 폼의 처음 값.
const BLANK: FormValues = {
  name: "",
  englishName: "",
  imageUrl: "",
  categories: [],
  difficulty: "normal",
  minPlayers: "2",
  maxPlayers: "4",
  playTimeMin: "30",
  playTimeMax: "60",
};

// 게임 한 건을 폼 칸 값으로 바꿉니다. 게임이 없으면 등록용 처음 값입니다.
function toFormValues(game?: BoardGame): FormValues {
  if (!game) return BLANK;
  return {
    name: game.name,
    englishName: game.englishName ?? "",
    imageUrl: game.imageUrl ?? "",
    categories: game.categories,
    difficulty: game.difficulty,
    minPlayers: String(game.minPlayers),
    maxPlayers: String(game.maxPlayers),
    playTimeMin: String(game.playTimeMin),
    playTimeMax: String(game.playTimeMax),
  };
}

// 게임 등록·수정이 함께 쓰는 창. 열려 있는 동안만 안쪽 폼을 그립니다.
export function GameFormDialog({
  title,
  description,
  submitLabel,
  game,
  action,
  open,
  onOpenChange,
  trigger,
}: {
  title: string;
  description: string;
  submitLabel: string;
  // 수정할 게임. 없으면 빈 폼(등록)입니다.
  game?: BoardGame;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactElement;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {/* 창을 열 때마다 새로 마운트되어 그때의 값·버전으로 시작합니다. */}
        <GameForm
          title={title}
          description={description}
          submitLabel={submitLabel}
          game={game}
          action={action}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

// 폼 본체: 입력 칸, 저장 결과 처리, 오류 표시.
function GameForm({
  title,
  description,
  submitLabel,
  game: latest,
  action,
  onSaved,
}: {
  title: string;
  description: string;
  submitLabel: string;
  game?: BoardGame;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  onSaved: () => void;
}) {
  // 창을 연 시점의 값. 열려 있는 동안 화면이 다시 받아져도 이 값과 버전을 쓰고,
  // 그사이 다른 직원이 고쳤다면 저장할 때 서버가 버전으로 알아채 덮어쓰지 않습니다.
  const [game] = useState(latest);
  const form = useDialogForm(action, {
    defaults: toFormValues(game),
    onSuccess: onSaved,
  });
  const { text, list, invalid } = form;
  const fieldError = form.errors;

  const textField = (name: string, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <FormTextField formState={form} idPrefix="game" name={name} label={label} {...props} />
  );

  const numberField = (name: string, label: string) =>
    textField(name, label, { type: "number", inputMode: "numeric", min: 1 });

  return (
    <form action={form.formAction} noValidate>
      {game && <input type="hidden" name="version" value={game.version} />}
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      {/* 실패하면 입력 칸만 다시 그려 입력값을 되살립니다. 폼 오류 영역과 버튼 줄은 그대로 두어 바뀐 오류가 읽히고 제출 버튼의 초점도 남습니다. */}
      <FieldGroup className="py-4">
        <FormErrorAlert message={form.formError} />
        <Fragment key={form.formKey}>
          {textField("name", "게임 이름")}
          {textField("englishName", "영문 이름 (선택)")}
          {textField("imageUrl", "이미지 주소 (선택)", {
            type: "url",
            placeholder: "https://",
          })}

          <FieldSet data-invalid={invalid("categories")}>
            <FieldLegend variant="label">카테고리</FieldLegend>
            <div className="grid grid-cols-2 gap-3">
              {GAME_CATEGORIES.map((category) => (
                <Field key={category} orientation="horizontal">
                  <Checkbox
                    id={`game-category-${category}`}
                    name="categories"
                    value={category}
                    defaultChecked={list("categories").includes(category)}
                    {...fieldA11y("game-categories", invalid("categories"))}
                  />
                  <FieldLabel htmlFor={`game-category-${category}`} className="font-normal">
                    {GAME_CATEGORY_LABELS[category]}
                  </FieldLabel>
                </Field>
              ))}
            </div>
            <FieldError id={errorIdOf("game-categories")} errors={fieldError("categories")} />
          </FieldSet>

          <div className="grid grid-cols-2 gap-4">
            <Field data-invalid={invalid("difficulty")} className="col-span-2">
              <FieldLabel htmlFor="game-difficulty">난이도</FieldLabel>
              <Select name="difficulty" items={DIFFICULTY_ITEMS} defaultValue={text("difficulty") || "normal"}>
                <SelectTrigger
                  id="game-difficulty"
                  className="w-full"
                  {...fieldA11y("game-difficulty", invalid("difficulty"))}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DIFFICULTY_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError id={errorIdOf("game-difficulty")} errors={fieldError("difficulty")} />
            </Field>
            {numberField("minPlayers", "최소 인원")}
            {numberField("maxPlayers", "최대 인원")}
            {numberField("playTimeMin", "최소 플레이 시간(분)")}
            {numberField("playTimeMax", "최대 플레이 시간(분)")}
          </div>
        </Fragment>
      </FieldGroup>

      <DialogFormFooter submitLabel={submitLabel} pending={form.pending} />
    </form>
  );
}
