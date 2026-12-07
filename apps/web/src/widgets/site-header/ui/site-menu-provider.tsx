// 서버가 읽은 유형 목록을 메뉴 컴포넌트(클라이언트)에 건네는 Context 공급자입니다.
"use client";

import { createContext, type ReactNode, use } from "react";

// 메뉴에 보일 유형 한 개
export interface MenuCategory {
  key: string;
  label: string;
}

// 기본값은 빈 목록
const MenuCategories = createContext<MenuCategory[]>([]);

// React 19부터는 Context 자체를 공급자 요소로 쓸 수 있습니다(<Context.Provider> 대신 <Context value>).
export function SiteMenuProvider({ categories, children }: { categories: MenuCategory[]; children: ReactNode }) {
  return <MenuCategories value={categories}>{children}</MenuCategories>;
}

// use()로 Context를 읽습니다. use는 조건문 안에서도 부를 수 있습니다.
export const useMenuCategories = () => use(MenuCategories);
