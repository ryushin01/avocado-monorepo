// 목록 화면 공통: 한 페이지(또는 무한 스크롤 한 묶음)에 보여 주는 개수.
export const LIST_PAGE_SIZE = 20;

export type ListRange = { offset: number; limit: number };

export type ListResult<T> = { items: T[]; total: number };

export function pageRange(page: number, size = LIST_PAGE_SIZE): ListRange {
  // 1쪽이면 0번째부터 size개를 읽습니다.
  return { offset: (page - 1) * size, limit: size };
}

export function slice<T>(items: T[], range?: ListRange): ListResult<T> {
  return {
    // 쪽 범위가 있으면 그 부분만 잘라 냅니다.
    items: range ? items.slice(range.offset, range.offset + range.limit) : items,
    // 전체 개수는 자르기 전 기준입니다.
    total: items.length,
  };
}

// URL의 page 파라미터. 1 이상의 정수가 아니면 1입니다.
export function parsePage(params: Record<string, string | string[] | undefined>) {
  // 쪽 번호가 배열로 오면 첫 값만 씁니다.
  const raw = Array.isArray(params.page) ? params.page[0] : params.page;
  const page = Number(raw);
  // 1 이상의 정수가 아니면 1쪽으로 봅니다.
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

// 쪽 번호 목록의 데이터: 첫 쪽(전체 개수를 알려 줌)과 주소의 쪽을 함께 받습니다.
// 주소의 쪽이 끝을 넘으면(지운 뒤 남은 옛 주소 등) 마지막 쪽으로 맞춰 그 쪽만 다시 받습니다.
export async function loadPage<T>(
  params: Record<string, string | string[] | undefined>,
  fetchPage: (range: ListRange) => Promise<ListResult<T>>,
) {
  // 주소의 쪽 번호.
  const requested = parsePage(params);
  // 첫 쪽과 요청한 쪽을 동시에 읽습니다(첫 쪽은 전체 개수를 알려 줍니다).
  const [first, wanted] = await Promise.all([
    fetchPage(pageRange(1)),
    requested > 1 ? fetchPage(pageRange(requested)) : undefined,
  ]);
  // 전체 쪽 수(최소 1쪽).
  const pageCount = Math.max(1, Math.ceil(first.total / LIST_PAGE_SIZE));
  // 요청한 쪽이 끝을 넘으면 마지막 쪽으로 맞춥니다.
  const page = Math.min(requested, pageCount);
  // 이미 읽은 쪽이면 다시 읽지 않고 재사용합니다.
  const current = page === 1 ? first : page === requested && wanted ? wanted : await fetchPage(pageRange(page));
  return { first, current, page, pageCount };
}

export type PageWindowItem = number | "ellipsis";

// 페이지 번호 목록. 처음·끝 페이지와 현재 페이지 앞뒤 siblings개를 보여 주고 사이는 말줄임으로 채웁니다.
// 예) 10쪽 중 5쪽 → 1 … 4 5 6 … 10
export function getPageWindow(page: number, pageCount: number, siblings = 1): PageWindowItem[] {
  // 처음·끝·현재·앞뒤·말줄임 2개를 다 보여 줘도 모자라지 않으면 전부 나열합니다.
  if (pageCount <= 5 + siblings * 2) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }

  const start = Math.max(2, page - siblings);
  const end = Math.min(pageCount - 1, page + siblings);
  const items: PageWindowItem[] = [1];

  // 말줄임이 한 페이지만 가리게 되면 그냥 그 번호를 보여 줍니다.
  if (start === 3) items.push(2);
  else if (start > 3) items.push("ellipsis");

  for (let p = start; p <= end; p++) items.push(p);

  if (end === pageCount - 2) items.push(pageCount - 1);
  else if (end < pageCount - 2) items.push("ellipsis");

  items.push(pageCount);
  return items;
}

// 검색 조건을 유지한 채 해당 페이지로 가는 링크. 빈 값과 1페이지는 생략합니다.
export function buildListHref(path: string, params: Record<string, string | undefined>, page = 1) {
  const search = new URLSearchParams();
  // 값이 있는 조건만 주소에 넣습니다.
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  // 1쪽은 주소에 쓰지 않습니다.
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
