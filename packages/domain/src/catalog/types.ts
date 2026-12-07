// 카탈로그의 타입과 화면 문구입니다. zod가 없어 브라우저·서버 어디서나 가볍게 가져다 씁니다.
// 게임 유형 목록. as const로 두면 각 값이 문자열 리터럴 타입이 되어 아래 GameCategory를 뽑을 수 있습니다.
export const GAME_CATEGORIES = [
  "strategy",
  "thematic",
  "family",
  "party",
  "abstract",
  "wargame",
  "customizable",
] as const;

// 배열 원소의 타입을 모은 유니언 타입("strategy" | "thematic" | …)입니다.
export type GameCategory = (typeof GAME_CATEGORIES)[number];

// 유형 키 → 화면에 보이는 한국어 이름. Record로 두면 유형을 더할 때 이름을 빠뜨리면 타입 오류가 납니다.
export const GAME_CATEGORY_LABELS: Record<GameCategory, string> = {
  strategy: "전략 게임",
  thematic: "테마 게임",
  family: "가족 게임",
  party: "파티 게임",
  abstract: "추상 전략 게임",
  wargame: "워게임",
  customizable: "컬렉터블 게임",
};

// 난이도 3단계. BoardGameGeek의 무게(weight) 값을 이 단계로 나눠 보여 줍니다.
export const GAME_DIFFICULTIES = ["easy", "normal", "hard"] as const;

export type GameDifficulty = (typeof GAME_DIFFICULTIES)[number];

export const GAME_DIFFICULTY_LABELS: Record<GameDifficulty, string> = {
  easy: "쉬움",
  normal: "보통",
  hard: "어려움",
};

// 유형 하나의 설명(홍보 사이트 유형 페이지 머리말)
export type CategoryInfo = {
  key: GameCategory;
  label: string;
  // BoardGameGeek에서 이 유형에 해당하는 분류 이름
  bggType: string;
  description: string;
};

// 게임 한 개의 카탈로그 정보
export type CatalogGame = {
  // BoardGameGeek 게임 번호. 주소(/game/<번호>)와 이미지 파일 이름에 씁니다.
  bggId: number;
  // BoardGameGeek 전체 순위
  rank: number;
  name: string;
  englishName: string;
  // 표지 원본 주소(BoardGameGeek)와, 함께 배포하는 작은 썸네일(원본을 못 받을 때 대신 씀)
  imageUrl: string;
  thumbnailUrl?: string;
  yearReleased: number;
  designers: string[];
  categories: GameCategory[];
  tags: string[];
  minPlayers: number;
  maxPlayers: number;
  // 가장 즐기기 좋은 인원(예: "3–4")
  bestPlayers: string;
  playTimeMin: number;
  playTimeMax: number;
  minAge: number;
  rating: number;
  // BoardGameGeek 무게(1~5, 클수록 어려움)
  weight: number;
  difficulty: GameDifficulty;
  // 한국어판이 나와 있는지
  koreanEdition: boolean;
};

// catalog.json 파일 전체의 모양
export type CatalogData = {
  categories: CategoryInfo[];
  games: CatalogGame[];
};
