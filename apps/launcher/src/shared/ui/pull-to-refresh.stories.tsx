import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { PullToRefresh } from "./pull-to-refresh";

const meta = {
  title: "키오스크/PullToRefresh",
  component: PullToRefresh,
} satisfies Meta<typeof PullToRefresh>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 머리글 오른쪽 끝의 "새로 고침" 버튼(44px). 터치 기기에서는 화면을 맨 위에서 아래로 당겨도 같은 일을 한다. */
export const Default: Story = {};
