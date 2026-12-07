"use client";

import { defaultRangeExtractor, useWindowVirtualizer, windowScroll } from "@tanstack/react-virtual";
import { RotateCw } from "lucide-react";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@avocado/ui/components/button";
import { ItemGroup } from "@avocado/ui/components/item";
import { Spinner } from "@avocado/ui/components/spinner";
import { LIST_PAGE_SIZE, type ListResult } from "@/shared/lib/list";

// 실제 높이는 그린 뒤에 다시 잽니다.
const ESTIMATED_ITEM_HEIGHT = 112;
const ITEM_GAP = 8;

type ListState<T> = {
  // 서버가 렌더링한 첫 묶음. 바뀌면(수정·등록 후 갱신) 이후 묶음도 다시 불러옵니다.
  firstPage: T[];
  // 스크롤하며 추가로 불러온 항목.
  more: T[];
  total: number;
  stale: boolean;
};

// 모바일 무한 스크롤 목록. 끝에 닿으면 다음 묶음을 불러옵니다. 이용 기록처럼 끝없이 늘어나는 목록도 가볍도록, 화면 근처의 항목만 그립니다(가상화).
// 조건이 바뀌면 부모가 key를 바꿔 처음부터 다시 시작합니다.
export function InfiniteList<T>({
  firstPage,
  total,
  fetchMore,
  getKey,
  renderItem,
  label,
}: {
  firstPage: T[];
  total: number;
  fetchMore: (offset: number, limit: number) => Promise<ListResult<T>>;
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  label: string;
}) {
  // TanStack Virtual은 내부 값을 직접 바꾸므로 React Compiler의 자동 메모이제이션에서 뺍니다.
  "use no memo";

  const [state, setState] = useState<ListState<T>>({
    firstPage,
    more: [],
    total,
    stale: false,
  });
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  // 이미 불러오는 중이면 다시 부르지 않게 막습니다.
  const loadingRef = useRef(false);
  // 목록 끝의 감시 요소.
  const sentinelRef = useRef<HTMLDivElement>(null);

  // 서버 데이터가 갱신되면 첫 묶음을 교체하고, 이미 불러온 범위는 다시 가져오도록 표시합니다.
  if (state.firstPage !== firstPage) {
    setState((s) => ({
      firstPage,
      more: s.more,
      total,
      stale: s.more.length > 0,
    }));
  }

  // fetchMore가 렌더링마다 새 함수여도 effect가 다시 돌지 않게, 늘 최신 함수를 부르는 effect 이벤트로 감쌉니다.
  const fetchRange = useEffectEvent((offset: number, limit: number) => fetchMore(offset, limit));

  useEffect(() => {
    if (!state.stale) return;
    let cancelled = false;
    fetchRange(state.firstPage.length, state.more.length)
      .then((result) => {
        if (cancelled) return;
        setState((s) => ({
          ...s,
          more: result.items,
          total: result.total,
          stale: false,
        }));
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ ...s, stale: false }));
      });
    return () => {
      cancelled = true;
    };
  }, [state.stale, state.firstPage.length, state.more.length]);

  const seen = new Set<string>();
  const items = [...state.firstPage, ...state.more].filter((item) => {
    const key = getKey(item);
    return !seen.has(key) && seen.add(key);
  });
  const loadedCount = state.firstPage.length + state.more.length;
  const hasMore = loadedCount < state.total;

  const listRef = useRef<HTMLDivElement>(null);
  // 목록 위쪽 요소의 위치(스크롤 기준점 계산용).
  const focusedIndex = useRef<number | null>(null);
  // 키보드 초점이 있는 항목의 번호.
  const [scrollMargin, setScrollMargin] = useState(0);
  // 위쪽 영역의 높이는 데이터와 함께 바뀔 수 있어 불러올 때마다 다시 잽니다.
  useLayoutEffect(() => {
    const top = listRef.current?.getBoundingClientRect().top ?? 0;
    setScrollMargin(top + window.scrollY);
  }, [items.length]);

  const mountedRef = useRef(false);
  const virtualizer = useWindowVirtualizer({
    count: items.length,
    estimateSize: () => ESTIMATED_ITEM_HEIGHT,
    gap: ITEM_GAP,
    overscan: 6,
    scrollMargin,
    // 서버는 창 크기를 모르므로 모바일 크기로 가정해, 첫 항목들을 처음 HTML에 넣습니다.
    initialRect: { width: 390, height: 844 },
    // 기본값은 첫 렌더링에서 window.scrollY를 읽습니다. 하이드레이션 전에 내렸거나 새로고침으로 위치가 복원되면
    // 서버와 다른 항목을 그려 하이드레이션이 깨지고 그 사이의 클릭이 사라집니다. 첫 렌더링은 맨 위 기준으로 그립니다.
    initialOffset: 0,
    // 라이브러리는 마운트할 때 initialOffset으로 창을 옮기므로, 그 한 번은 막아 사용자의 스크롤 위치를 지킵니다.
    scrollToFn: (offset, options, instance) => {
      if (mountedRef.current) windowScroll(offset, options, instance);
    },
    getItemKey: (index) => getKey(items[index]),
    // 초점이 있는 항목은 화면 밖으로 나가도 지우지 않습니다. 지우면 키보드 초점이 페이지 처음으로 튕깁니다.
    rangeExtractor: (range) => {
      const indexes = defaultRangeExtractor(range);
      const focused = focusedIndex.current;
      return focused === null || focused >= range.count || indexes.includes(focused)
        ? indexes
        : [...indexes, focused].sort((a, b) => a - b);
    },
  });

  // 위 virtualizer의 마운트 처리 뒤에 실행됩니다. 실제 위치는 라이브러리의 스크롤 처리기가 읽게 합니다.
  useLayoutEffect(() => {
    mountedRef.current = true;
    if (window.scrollY !== 0) window.dispatchEvent(new Event("scroll"));
  }, []);

  async function loadMore() {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setStatus("loading");
    try {
      // 다음 묶음을 불러와 뒤에 이어 붙입니다.
      const result = await fetchMore(loadedCount, LIST_PAGE_SIZE);
      setState((s) => ({
        ...s,
        more: [...s.more, ...result.items],
        total: result.total,
      }));
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      loadingRef.current = false;
    }
  }

  const onSentinelVisible = useEffectEvent(() => void loadMore());
  // 감시 요소가 화면 근처에 오면 다음 묶음을 불러옵니다. 불러온 개수가 바뀔 때마다
  // 다시 관찰하므로, 한 묶음으로 화면이 다 차지 않으면 바로 이어서 불러옵니다.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || status !== "idle") return;
    // 감시 요소가 화면 근처(300px)에 오면 다음 묶음을 불러옵니다.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onSentinelVisible();
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, status, loadedCount]);

  return (
    <div className="flex flex-col gap-3">
      <div ref={listRef}>
        <ItemGroup className="relative block" style={{ height: virtualizer.getTotalSize() }} aria-label={label}>
          {virtualizer.getVirtualItems().map((row) => (
            <div
              key={row.key}
              ref={virtualizer.measureElement}
              role="listitem"
              // 화면에 일부만 있어도 스크린 리더가 전체 개수와 위치를 알 수 있게 합니다.
              aria-setsize={hasMore ? state.total : items.length}
              aria-posinset={row.index + 1}
              data-index={row.index}
              className="absolute top-0 left-0 w-full"
              style={{ transform: `translateY(${row.start - scrollMargin}px)` }}
              onFocusCapture={() => {
                focusedIndex.current = row.index;
              }}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) focusedIndex.current = null;
              }}
            >
              {renderItem(items[row.index])}
            </div>
          ))}
        </ItemGroup>
      </div>

      <div
        ref={sentinelRef}
        data-testid="load-more-sentinel"
        className="flex min-h-12 items-center justify-center text-sm text-muted-foreground"
      >
        {status === "loading" && (
          <span className="flex items-center gap-2">
            <Spinner />
            불러오는 중…
          </span>
        )}
        {status === "error" && (
          <Button variant="outline" size="sm" onClick={() => void loadMore()}>
            <RotateCw />
            다시 시도
          </Button>
        )}
        {status === "idle" && !hasMore && items.length > LIST_PAGE_SIZE && <span>모두 불러왔습니다</span>}
      </div>
    </div>
  );
}
