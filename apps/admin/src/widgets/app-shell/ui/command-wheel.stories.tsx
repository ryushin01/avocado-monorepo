import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Plus } from "lucide-react";

import { Button } from "@avocado/ui/components/button";
import { SidebarProvider } from "@avocado/ui/components/sidebar";

import { getNavItemsFor } from "../model/navigation";
import { CommandWheel } from "./command-wheel";

const meta = {
  title: "백오피스/CommandWheel",
  component: CommandWheel,
  args: { navItems: getNavItemsFor({ role: "admin" }) },
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SidebarProvider>
        {/* 휠은 본문(#main)의 data-wheel-action 버튼을 "현재 화면" 항목으로 가져온다. */}
        <div id="main" className="flex min-h-80 flex-1 items-start gap-2 p-6">
          <Button data-wheel-action>
            <Plus />
            게임 등록
          </Button>
          <input type="search" aria-label="검색어" className="h-8 border border-input px-2" />
        </div>
        <Story />
      </SidebarProvider>
    ),
  ],
} satisfies Meta<typeof CommandWheel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 오른쪽 아래의 휠 버튼. 누르거나 Alt+W로 열고, 마우스 휠·방향키로 돌려 Enter로 실행한다. */
export const Default: Story = {};
