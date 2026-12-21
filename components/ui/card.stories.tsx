import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";

const meta: Meta<typeof Card> = {
  title: "UI/Card",
  component: Card,
  tags: ["autodocs"],
  argTypes: {
    size: {
      control: "radio",
      options: ["default", "sm"],
    },
  },
  args: { size: "default" },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>된장찌개</CardTitle>
        <CardDescription>구수하고 깊은 맛의 한국 전통 된장찌개</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-fg-neutral-tertiary text-sm">두부, 애호박, 된장, 멸치육수를 넣고 10분간 끓입니다.</p>
      </CardContent>
    </Card>
  ),
};

export const WithFooter: Story = {
  name: "With Footer",
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>된장찌개</CardTitle>
        <CardDescription>구수하고 깊은 맛의 한국 전통 된장찌개</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-fg-neutral-tertiary text-sm">두부, 애호박, 된장, 멸치육수를 넣고 10분간 끓입니다.</p>
      </CardContent>
      <CardFooter className="border-t gap-2">
        <Button variant="secondary" size="sm" className="flex-1">취소</Button>
        <Button variant="brand" size="sm" className="flex-1">분석하기</Button>
      </CardFooter>
    </Card>
  ),
};

export const WithAction: Story = {
  name: "With Action",
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>된장찌개</CardTitle>
        <CardDescription>구수하고 깊은 맛의 한국 전통 된장찌개</CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm">⋯</Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-fg-neutral-tertiary text-sm">두부, 애호박, 된장, 멸치육수를 넣고 10분간 끓입니다.</p>
      </CardContent>
    </Card>
  ),
};

export const SizeSm: Story = {
  name: "Size / SM",
  render: () => (
    <Card size="sm">
      <CardHeader>
        <CardTitle>간단 메모</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-fg-neutral-tertiary text-sm">컴팩트한 카드 레이아웃입니다.</p>
      </CardContent>
    </Card>
  ),
};
