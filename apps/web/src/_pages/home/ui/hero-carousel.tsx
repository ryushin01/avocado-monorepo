// 홈 큰 사진은 넘김·정지 조작이 있어 클라이언트 컴포넌트입니다.
"use client";

import Autoplay from "embla-carousel-autoplay";
import { Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

import { Button } from "@avocado/ui/components/button";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@avocado/ui/components/carousel";

import { HERO_IMAGES } from "@/shared/config";

// 이전·다음·정지 버튼의 공통 모양(사진 위에서 보이도록 어두운 바탕)
const CONTROL = "size-10 rounded-full border-white/60 bg-black/40 text-white hover:bg-black/60 hover:text-white";

// 홈 큰 사진. 3.5초마다 넘어가고, 손님이 만지거나 정지 버튼을 누르면 멈춥니다.
export function HeroCarousel() {
  // 플러그인은 한 번만 만듭니다. 렌더링마다 새로 만들면 자동 넘김이 처음부터 다시 시작됩니다.
  const [plugins] = useState(() => [Autoplay({ delay: 3500, stopOnInteraction: true })]);
  // 캐러셀 조작 객체. 준비되면 setApi로 들어옵니다.
  const [api, setApi] = useState<CarouselApi>();
  // 지금 보이는 사진 순번(진행 막대에 씀)과 자동 넘김 상태
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);

  // 조작 객체가 준비되면 상태 이벤트를 구독합니다.
  useEffect(() => {
    if (!api) return;
    const onSelect = () => setSelected(api.selectedScrollSnap());
    const onPlay = () => setPlaying(true);
    const onStop = () => setPlaying(false);
    api.on("select", onSelect);
    api.on("autoplay:play", onPlay);
    api.on("autoplay:stop", onStop);
    // 움직임 줄이기를 켠 사람에게는 자동 넘김을 처음부터 멈춥니다(WCAG 2.2.2).
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) plugins[0].stop();
    // 정리: 구독을 모두 뗍니다.
    return () => {
      api.off("select", onSelect);
      api.off("autoplay:play", onPlay);
      api.off("autoplay:stop", onStop);
    };
  }, [api, plugins]);

  // 큰 사진 틀. loop면 끝에서 처음으로 이어집니다.
  return (
    <Carousel opts={{ loop: true }} plugins={plugins} setApi={setApi} aria-label="매장 분위기 사진">
      <CarouselContent className="ml-0">
        {/* 사진마다 슬라이드 한 장. 첫 사진만 priority로 먼저 받습니다. */}
        {HERO_IMAGES.map((image, i) => (
          <CarouselItem key={image.src} className="relative h-[90svh] pl-0 lg:h-screen">
            {/* 사진은 이미 줄인 webp라 최적화 서버를 거치지 않습니다(변환 한도 402에도 그대로 보이게). */}
            <Image src={image.src} unoptimized alt={image.alt} fill priority={i === 0} className="object-cover" />
          </CarouselItem>
        ))}
      </CarouselContent>
      {/* 아래 조작 줄: 진행 막대, 이전, 정지·재생, 다음 */}
      <div className="absolute inset-x-5 bottom-5 z-20 flex items-center gap-2 lg:inset-x-[60px] lg:bottom-10">
        {/* 진행 막대는 장식이라 화면 낭독기에서 숨깁니다. */}
        <div aria-hidden className="mr-2 h-0.5 flex-1 bg-white/40">
          <div
            className="h-full bg-white transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${((selected + 1) / HERO_IMAGES.length) * 100}%` }}
          />
        </div>
        <CarouselPrevious className={`static ${CONTROL}`} />
        <Button
          variant="outline"
          size="icon"
          // 정지·재생 버튼. 캐러셀이 준비되기 전에 누르면 클릭이 사라지므로 그때까지 막습니다.
          aria-label={playing ? "자동 넘김 정지" : "자동 넘김 재생"}
          disabled={!api}
          onClick={() => (playing ? plugins[0].stop() : plugins[0].play())}
          className={CONTROL}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
        <CarouselNext className={`static ${CONTROL}`} />
      </div>
    </Carousel>
  );
}
