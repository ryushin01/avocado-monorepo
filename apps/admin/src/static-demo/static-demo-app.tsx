"use client";

import type { ReactNode } from "react";

import { StaticDemoRouter, type StaticDemoRoute } from "@avocado/ui/static-demo/router";

import { BackofficeLayout } from "@/_app";
import { AuditPage } from "@/_pages/audit";
import { CafesPage } from "@/_pages/cafes";
import { DashboardPage } from "@/_pages/dashboard";
import { ForbiddenPage } from "@/_pages/forbidden";
import { GamesPage } from "@/_pages/games";
import { InventoryPage } from "@/_pages/inventory";
import { LoginPage } from "@/_pages/login";
import { NotFoundPage } from "@/_pages/not-found";
import { PasswordPage } from "@/_pages/password";
import { PlaysPage } from "@/_pages/plays";
import { ReservationsPage } from "@/_pages/reservations";
import { StaffPage } from "@/_pages/staff";
import { StatsPage } from "@/_pages/stats";

type PageProps = { searchParams: Promise<Record<string, string>>; params: Promise<object> };
type Page = (props: PageProps) => ReactNode;

const BACKOFFICE: Record<string, Page> = {
  "/": DashboardPage,
  "/audit": AuditPage,
  "/cafes": CafesPage,
  "/games": GamesPage,
  "/inventory": InventoryPage,
  "/plays": PlaysPage,
  "/reservations": ReservationsPage,
  "/staff": StaffPage,
  "/stats": StatsPage,
};
const STANDALONE: Record<string, Page> = { "/login": LoginPage, "/password": PasswordPage };

/** 주소 → 평소 라우트(src/app)와 같은 레이아웃·화면 */
const route: StaticDemoRoute = (path, query) => {
  const props: PageProps = { searchParams: Promise.resolve(query), params: Promise.resolve({}) };
  const Standalone = STANDALONE[path];
  if (Standalone) return <Standalone {...props} />;
  const Page = BACKOFFICE[path];
  if (!Page) return <NotFoundPage />;
  return (
    <BackofficeLayout params={props.params}>
      <Page {...props} />
    </BackofficeLayout>
  );
};

export function StaticDemoApp() {
  return <StaticDemoRouter route={route} fallbacks={{ forbidden: <ForbiddenPage />, notFound: <NotFoundPage /> }} />;
}
