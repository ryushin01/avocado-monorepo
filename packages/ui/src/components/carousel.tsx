// 넘기는 사진 틀(shadcn/ui Carousel, Embla 기반)입니다. 끝에 닿은 버튼은 초점이 사라지지 않게 disabled 대신
// aria-disabled를 쓰고, 화면 밖 슬라이드는 inert로 Tab 순서에서 빼도록 고쳤습니다.
"use client";

import * as React from "react";
import { cn } from "cn";
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";

import { Button } from "./button";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

// Embla가 돌려주는 조작 객체(다음·이전으로 넘기기, 이벤트 구독 등)의 타입
type CarouselApi = UseEmblaCarouselType[1];
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>;
type CarouselOptions = UseCarouselParameters[0];
type CarouselPlugin = UseCarouselParameters[1];

// 바깥에서 받는 설정: Embla 옵션, 플러그인(자동 넘김 등), 방향, 조작 객체를 받을 함수
type CarouselProps = {
  opts?: CarouselOptions;
  plugins?: CarouselPlugin;
  orientation?: "horizontal" | "vertical";
  setApi?: (api: CarouselApi) => void;
};

// 하위 부품(내용·이전·다음 버튼)이 Context로 함께 읽는 값
type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0];
  api: ReturnType<typeof useEmblaCarousel>[1];
  scrollPrev: () => void;
  scrollNext: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
} & CarouselProps;

// 이전·다음 버튼의 공통 모양. 넘길 수 없으면(aria-disabled) 흐리게 보입니다.
const CAROUSEL_BUTTON =
  "absolute touch-manipulation rounded-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

// 하위 부품에 상태를 건네는 Context. 바깥에서 쓰면 null이라 아래 훅이 오류를 냅니다.
const CarouselContext = React.createContext<CarouselContextProps | null>(null);

// Carousel 안에서만 쓸 수 있는 훅
function useCarousel() {
  const context = React.useContext(CarouselContext);

  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />");
  }

  return context;
}

// 틀 전체
function Carousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & CarouselProps) {
  // Embla를 붙일 ref와 조작 객체를 받습니다. 방향에 따라 x·y축을 정합니다.
  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      axis: orientation === "horizontal" ? "x" : "y",
    },
    plugins,
  );
  // 처음·끝에 닿았는지(버튼 상태)
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);

  // 지금 위치에서 앞뒤로 넘길 수 있는지 다시 읽습니다.
  const onSelect = React.useCallback((api: CarouselApi) => {
    if (!api) return;
    setCanScrollPrev(api.canScrollPrev());
    setCanScrollNext(api.canScrollNext());
  }, []);

  const scrollPrev = React.useCallback(() => {
    api?.scrollPrev();
  }, [api]);

  const scrollNext = React.useCallback(() => {
    api?.scrollNext();
  }, [api]);

  // 틀 안에서 좌우 화살표를 누르면 넘깁니다.
  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollNext();
      }
    },
    [scrollPrev, scrollNext],
  );

  // 바깥(예: 홍보 사이트 히어로)이 조작 객체를 쓸 수 있게 넘겨 줍니다.
  React.useEffect(() => {
    if (!api || !setApi) return;
    setApi(api);
  }, [api, setApi]);

  // 준비되면 버튼 상태를 맞추고, 다시 초기화·넘길 때마다 다시 맞춥니다.
  React.useEffect(() => {
    if (!api) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    onSelect(api);
    api.on("reInit", onSelect);
    api.on("select", onSelect);

    return () => {
      api?.off("select", onSelect);
    };
  }, [api, onSelect]);

  // 화면 밖 슬라이드는 inert로 Tab·화면 낭독기에서 빼고, 지금 초점이 있는 슬라이드는 그대로 둡니다.
  React.useEffect(() => {
    if (!api) return;
    const syncInert = () => {
      const inView = api.slidesInView();
      // 아직 크기를 재기 전이면(보이는 슬라이드 0개) 건드리지 않습니다.
      if (inView.length === 0) return;
      api.slideNodes().forEach((slide, index) => {
        slide.inert = !inView.includes(index) && !slide.contains(document.activeElement);
      });
    };
    syncInert();
    // 보이는 슬라이드가 바뀌거나 초점이 틀 밖으로 나갈 때 다시 맞춥니다.
    api.on("slidesInView", syncInert);
    const root = api.rootNode();
    root.addEventListener("focusout", syncInert);

    return () => {
      api.off("slidesInView", syncInert);
      root.removeEventListener("focusout", syncInert);
    };
  }, [api]);

  return (
    <CarouselContext.Provider
      value={{
        carouselRef,
        api: api,
        opts,
        orientation: orientation || (opts?.axis === "y" ? "vertical" : "horizontal"),
        scrollPrev,
        scrollNext,
        canScrollPrev,
        canScrollNext,
      }}
    >
      <div
        onKeyDownCapture={handleKeyDown}
        className={cn("relative", className)}
        // 이름 있는 영역 + "carousel"이라는 역할 설명(WAI-ARIA 캐러셀 패턴)
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

// 넘어가는 띠. 바깥 상자가 넘친 부분을 가립니다.
function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef, orientation } = useCarousel();

  return (
    <div ref={carouselRef} className="overflow-hidden" data-slot="carousel-content">
      <div className={cn("flex", orientation === "horizontal" ? "-ml-4" : "-mt-4 flex-col", className)} {...props} />
    </div>
  );
}

// 슬라이드 하나("slide" 역할 설명이 붙은 묶음)
function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  const { orientation } = useCarousel();

  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn("min-w-0 shrink-0 grow-0 basis-full", orientation === "horizontal" ? "pl-4" : "pt-4", className)}
      {...props}
    />
  );
}

// 이전 버튼. 처음에 닿으면 aria-disabled(초점은 남음)
function CarouselPrevious({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollPrev, canScrollPrev } = useCarousel();

  return (
    <Button
      data-slot="carousel-previous"
      variant={variant}
      size={size}
      className={cn(
        CAROUSEL_BUTTON,
        orientation === "horizontal" ? "inset-y-0 -left-12 my-auto" : "-top-12 left-1/2 -translate-x-1/2 rotate-90",
        className,
      )}
      aria-disabled={!canScrollPrev}
      onClick={scrollPrev}
      {...props}
    >
      <ChevronLeftIcon />
      <span className="sr-only">이전 슬라이드</span>
    </Button>
  );
}

// 다음 버튼
function CarouselNext({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollNext, canScrollNext } = useCarousel();

  return (
    <Button
      data-slot="carousel-next"
      variant={variant}
      size={size}
      className={cn(
        CAROUSEL_BUTTON,
        orientation === "horizontal" ? "inset-y-0 -right-12 my-auto" : "-bottom-12 left-1/2 -translate-x-1/2 rotate-90",
        className,
      )}
      aria-disabled={!canScrollNext}
      onClick={scrollNext}
      {...props}
    >
      <ChevronRightIcon />
      <span className="sr-only">다음 슬라이드</span>
    </Button>
  );
}

export { type CarouselApi, Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext, useCarousel };
