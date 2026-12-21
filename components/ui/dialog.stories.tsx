import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./button";
import { Input } from "./input";
import { Label } from "./label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

const meta: Meta<typeof Dialog> = {
  title: "UI/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
};

export default meta;
type Story = StoryObj<typeof Dialog>;

export const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">다이얼로그 열기</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>된장찌개 분석 결과</DialogTitle>
          <DialogDescription>
            이 레시피에 포함된 재료를 분석했습니다.
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-fg-neutral-tertiary">
          두부, 애호박, 된장, 멸치육수 — 모두 섭취 가능합니다.
        </p>
      </DialogContent>
    </Dialog>
  ),
};

export const WithForm: Story = {
  name: "With Form",
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="brand">재료 추가</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>제외 재료 추가</DialogTitle>
          <DialogDescription>먹지 못하는 재료를 추가하세요.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ingredient-name">재료 이름</Label>
            <Input id="ingredient-name" placeholder="예: 새우, 견과류" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary">취소</Button>
          <Button variant="brand">추가하기</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const WithCloseButton: Story = {
  name: "With Footer Close",
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">확인 다이얼로그</Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>삭제 확인</DialogTitle>
          <DialogDescription>
            이 작업은 되돌릴 수 없습니다. 정말 삭제하시겠습니까?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter showCloseButton>
          <Button variant="destructive">삭제</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};
