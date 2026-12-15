import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { SelectionButtonGroup, type SelectionValue } from "./selection-button-group";

const meta: Meta<typeof SelectionButtonGroup> = {
  title: "Components/SelectionButtonGroup",
  component: SelectionButtonGroup,
  parameters: {
    layout: "padded",
    backgrounds: { default: "white" },
  },
  argTypes: {
    value: {
      control: "radio",
      options: ["have", "dont_have", null],
    },
  },
};
export default meta;
type Story = StoryObj<typeof SelectionButtonGroup>;

function Controlled({ initial }: { initial: SelectionValue | null }) {
  const [value, setValue] = useState<SelectionValue | null>(initial);
  return (
    <div className="max-w-sm space-y-2">
      <p className="type-caption text-fg-neutral-muted mb-3">
        선택값: <code>{value ?? "null (미선택)"}</code>
      </p>
      <SelectionButtonGroup value={value} onChange={setValue} />
    </div>
  );
}

export const Default: Story = {
  name: "미선택 (Default)",
  render: () => <Controlled initial={null} />,
};

export const HaveSelected: Story = {
  name: "있어요 선택 (Selected)",
  render: () => <Controlled initial="have" />,
};

export const DontHaveSelected: Story = {
  name: "없어요 선택 (Selected)",
  render: () => <Controlled initial="dont_have" />,
};

export const InteractiveToggle: Story = {
  name: "인터랙션 — 토글 & 재선택",
  render: () => (
    <div className="max-w-sm space-y-6">
      <div>
        <p className="type-caption-strong text-fg-neutral-muted mb-1">쪽파가 있나요?</p>
        <Controlled initial={null} />
      </div>
      <div>
        <p className="type-caption-strong text-fg-neutral-muted mb-1">간장이 있나요?</p>
        <Controlled initial="have" />
      </div>
      <div>
        <p className="type-caption-strong text-fg-neutral-muted mb-1">올리브유가 있나요?</p>
        <Controlled initial="dont_have" />
      </div>
    </div>
  ),
};

function InVerdictCardDemo() {
  const [haveStatus, setHaveStatus] = useState<SelectionValue | null>(null);

  const isStrike = haveStatus === "have";
  const repDim = haveStatus === "dont_have";

  return (
    <div className="max-w-sm bg-bg-layer-default rounded-xl p-6 space-y-4">
      {/* 카드 헤더 — 기존 재료 */}
      <div>
        <span className="type-caption-strong text-fg-warning-contrast bg-bg-warning-weak px-2 py-0.5 rounded-full">대체 가능</span>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          <span className={isStrike ? "type-heading-3 line-through text-fg-neutral-subtle" : "type-heading-3"}>
            올리브유
          </span>
        </div>
      </div>

      {/* 대체 재료 */}
      <div className="flex items-start gap-2">
        <span className="text-fg-neutral-subtle mt-1">↳</span>
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span className={repDim ? "type-heading-3 text-fg-neutral-subtle" : "type-heading-3"}>
            식용유
          </span>
        </div>
      </div>

      {/* 보유 여부 질문 */}
      <div>
        <p className="type-caption-strong text-fg-neutral mb-2">식용유가 있나요?</p>
        <SelectionButtonGroup value={haveStatus} onChange={setHaveStatus} />
      </div>

      <p className="type-caption text-fg-neutral-subtle">
        상태: {haveStatus === "have" ? "있어요 → border-stroke-brand-solid + text-fg-neutral" : haveStatus === "dont_have" ? "없어요 → border-stroke-brand-solid + text-fg-neutral" : "미선택 → border-transparent + text-fg-neutral-muted"}
      </p>
    </div>
  );
}

export const InVerdictCard: Story = {
  name: "대체 재료 카드 — 취소선 + 상태 연동",
  render: () => <InVerdictCardDemo />,
};
