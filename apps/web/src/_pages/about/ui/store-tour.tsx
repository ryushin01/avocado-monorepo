// 매장 둘러보기: 세로로 스크롤하면 사진이 옆으로 걸어가듯 지나갑니다(CSS 스크롤 타임라인, globals.css의 .store-tour-*).
import Image from "next/image";
import type { CSSProperties } from "react";

import { HERO_IMAGES } from "@/shared/config";

// 사진 순서에 맞춘 공간 이름
const SPACES = ["체스 테이블", "탐험 테이블", "일꾼 놓기 테이블", "타일 테이블", "파티 테이블"];

// 움직임 줄이기를 켜면 CSS가 효과를 끄고 사진이 그냥 세로로 쌓입니다.
export function StoreTour() {
  return (
    // 둘러보기 구역 틀. CSS 클래스(.store-tour-*)가 스크롤 타임라인을 겁니다.
    <section aria-labelledby="tour-title" className="store-tour">
      <div className="store-tour-stage">
        <div className="flex flex-col gap-2 px-5 lg:px-[60px]">
          <p lang="en" className="text-sm tracking-[4px] text-muted-foreground">
            SPACE TOUR
          </p>
          <h2 id="tour-title" className="text-2xl font-bold">
            매장 둘러보기
          </h2>
        </div>
        <ol className="store-tour-track">
          {HERO_IMAGES.map((image, i) => (
            <li
              key={image.src}
              className="store-tour-room"
              // 사진 개수(--n)와 순번(--i)을 CSS 변수로 넘겨, CSS가 사진마다 확대 시점을 계산합니다.
              style={{ "--i": i, "--n": HERO_IMAGES.length } as CSSProperties}
            >
              <div className="store-tour-photo">
                <Image src={image.src} alt={image.alt} fill unoptimized className="object-cover" />
              </div>
              <p className="flex items-baseline gap-3">
                <span lang="en" className="font-stat text-sm text-muted-foreground tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-bold">{SPACES[i]}</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
