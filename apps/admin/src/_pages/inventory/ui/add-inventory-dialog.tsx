"use client";

import { Loader2, Plus } from "lucide-react";
import { Fragment, useState, useTransition } from "react";

import { addInventoryAction, searchAddableGamesAction } from "../api/actions";
import { FormErrorAlert } from "@/shared/ui/form-error-alert";
import { useDialogForm } from "@/shared/lib/use-dialog-form";
import { Button } from "@avocado/ui/components/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@avocado/ui/components/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@avocado/ui/components/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@avocado/ui/components/field";
import { Input } from "@avocado/ui/components/input";
import type { BoardGame } from "@/entities/game";
import { DialogFormFooter } from "@/shared/ui/dialog-form-footer";
import { errorIdOf, fieldA11y } from "@/shared/lib/field-a11y";

// 재고에 게임을 추가하는 버튼과 창. 이 매장에 아직 없는 게임을 골라 수량과 함께 추가합니다.
export function AddInventoryDialog({ cafeId, cafeName }: { cafeId: string; cafeName: string }) {
  const [open, setOpen] = useState(false);
  const [games, setGames] = useState<BoardGame[] | null>(null);
  const [loading, startLoading] = useTransition();

  const form = useDialogForm(addInventoryAction.bind(null, cafeId), {
    defaults: { gameId: "", quantity: "1" },
    onSuccess: () => setOpen(false),
  });

  // 열 때마다 최신 후보(이 매장에 아직 없는 게임)를 불러옵니다.
  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setGames(null);
    // 열 때마다 이 매장에 없는 게임 후보를 새로 읽습니다.
    startLoading(async () => setGames(await searchAddableGamesAction(cafeId, "")));
  };

  const selectedId = form.text("gameId");
  const selected = games?.find((g) => g.id === selectedId) ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* data-wheel-action: 명령 휠이 이 버튼을 '현재 화면의 작업'으로 가져갑니다. */}
      <DialogTrigger data-wheel-action render={<Button />}>
        <Plus />
        게임 추가
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form action={form.formAction} noValidate>
          <DialogHeader>
            <DialogTitle>재고에 게임 추가</DialogTitle>
            <DialogDescription>
              카탈로그에서 {cafeName}에 아직 없는 게임을 골라 추가합니다. 추가 직후 상태는 &lsquo;이용
              가능&rsquo;입니다.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup className="py-4">
            <FormErrorAlert message={form.formError} />
            {/* 실패하면 입력 칸만 다시 그려 입력값을 되살립니다. 폼 오류 영역과 버튼 줄은 그대로 두어 바뀐 오류가 읽히고 제출 버튼의 초점도 남습니다. */}
            <Fragment key={form.formKey}>
              <Field data-invalid={form.invalid("gameId")}>
                <FieldLabel htmlFor="inventory-game">게임</FieldLabel>
                {games === null || loading ? (
                  <div className="flex h-8 items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    게임 목록을 불러오는 중…
                  </div>
                ) : (
                  <Combobox
                    name="gameId"
                    items={games}
                    defaultValue={selected}
                    itemToStringLabel={(game: BoardGame) => game.name}
                    itemToStringValue={(game: BoardGame) => game.id}
                  >
                    <ComboboxInput
                      id="inventory-game"
                      placeholder="게임 이름 검색"
                      {...fieldA11y("inventory-game", form.invalid("gameId"))}
                      className="w-full"
                    />
                    <ComboboxContent>
                      <ComboboxEmpty>추가할 수 있는 게임이 없습니다.</ComboboxEmpty>
                      <ComboboxList>
                        {(game: BoardGame) => (
                          <ComboboxItem key={game.id} value={game}>
                            {game.name}
                            {game.englishName && (
                              <span className="truncate text-xs text-muted-foreground">{game.englishName}</span>
                            )}
                          </ComboboxItem>
                        )}
                      </ComboboxList>
                    </ComboboxContent>
                  </Combobox>
                )}
                <FieldError id={errorIdOf("inventory-game")} errors={form.errors("gameId")} />
              </Field>
              <Field data-invalid={form.invalid("quantity")}>
                <FieldLabel htmlFor="inventory-add-quantity">보유 수량</FieldLabel>
                <Input
                  id="inventory-add-quantity"
                  name="quantity"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  defaultValue={form.text("quantity")}
                  {...fieldA11y("inventory-add-quantity", form.invalid("quantity"))}
                />
                <FieldError id={errorIdOf("inventory-add-quantity")} errors={form.errors("quantity")} />
              </Field>
            </Fragment>
          </FieldGroup>

          <DialogFormFooter submitLabel="추가" pending={form.pending} disabled={loading} />
        </form>
      </DialogContent>
    </Dialog>
  );
}
