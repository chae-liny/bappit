import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { SelectionButtonGroup, type SelectionValue } from "./selection-button-group";
import { Badge } from "./badge";
import { resolveSubstituteStatus } from "@/lib/ingredient-resolution";
import { RecipeIngredientCtaButtons } from "@/components/RecipeIngredientCtaButtons";

const meta: Meta<typeof SelectionButtonGroup> = {
  title: "Components/SelectionButtonGroup",
  component: SelectionButtonGroup,
  parameters: {
    layout: "padded",
    backgrounds: { default: "white" },
    docs: {
      description: {
        component: "Secondary 버튼 Variant를 사용합니다. 미선택 배경은 bg-neutral-muted, 선택 배경은 흰색 bg-layer-default입니다. 선택 표시는 크기와 내부 콘텐츠 위치를 유지하는 Inside 2px Stroke이며, 키보드 Focus Ring은 기존 Button Focus Ring을 사용합니다.",
      },
    },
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
      <p className="type-caption text-fg-neutral-secondary mb-3">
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
        <p className="type-caption-strong text-fg-neutral-secondary mb-1">쪽파가 있나요?</p>
        <Controlled initial={null} />
      </div>
      <div>
        <p className="type-caption-strong text-fg-neutral-secondary mb-1">간장이 있나요?</p>
        <Controlled initial="have" />
      </div>
      <div>
        <p className="type-caption-strong text-fg-neutral-secondary mb-1">올리브유가 있나요?</p>
        <Controlled initial="dont_have" />
      </div>
    </div>
  ),
};

function InVerdictCardDemo({
  initial = null,
  canOmit = true,
}: {
  initial?: SelectionValue | null;
  canOmit?: boolean | null;
}) {
  const [haveStatus, setHaveStatus] = useState<SelectionValue | null>(initial);
  const resolution = resolveSubstituteStatus(haveStatus ?? undefined, canOmit);
  const isStrike = resolution === "substitute" || resolution === "omit";
  const repDim = resolution === "omit" || resolution === "unresolvable" || resolution === "uncertain";
  const badge = resolution === "omit"
    ? <Badge variant="optional">없어도 무방</Badge>
    : resolution === "unresolvable"
      ? <Badge variant="replacement_needed">대체재 필요</Badge>
      : resolution === "uncertain"
        ? <Badge variant="uncertain">판단 불가</Badge>
        : <Badge variant="substitute">대체 가능</Badge>;

  return (
    <div className="max-w-sm bg-bg-layer-basement rounded-xl p-4">
      <div className="bg-bg-layer-default rounded-xl p-5 space-y-4">
        {/* 카드 헤더 — 기존 재료 */}
        <div>
          {badge}
          <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className={isStrike ? "type-heading-3 line-through text-fg-neutral-tertiary" : "type-heading-3"}>
              올리브유
            </span>
          </div>
        </div>

        {/* 대체 재료 */}
        <div className="flex items-start gap-2">
          <span className="text-fg-neutral-tertiary mt-1">↳</span>
          <div className="flex flex-wrap items-baseline gap-x-1.5">
            <span className={repDim ? "type-heading-3 text-fg-neutral-tertiary" : "type-heading-3"}>
              식용유
            </span>
          </div>
        </div>

        {/* 보유 여부 질문 */}
        <div>
          <p className="type-caption-strong text-fg-neutral-primary mb-2">위 재료가 모두 있나요?</p>
          <SelectionButtonGroup value={haveStatus} onChange={setHaveStatus} />
        </div>

        {resolution === "omit" && (
          <p className="type-body-2 text-fg-neutral-primary">대체 재료가 없어도 생략할 수 있어요. 감칠맛은 조금 줄어들 수 있어요.</p>
        )}
        {resolution === "unresolvable" && (
          <p className="type-body-2 text-fg-neutral-primary">대체 재료 없이 생략하면 요리의 완성도가 크게 떨어져요.</p>
        )}
        {resolution === "uncertain" && (
          <p className="type-body-2 text-fg-neutral-secondary">생략 가능 여부를 판단할 수 없어 원래 재료가 필요해요.</p>
        )}

        <RecipeIngredientCtaButtons
          showPersonalized={resolution === "substitute" || resolution === "omit" || resolution === "unconfirmed"}
          personalizedDisabled={resolution === "unconfirmed"}
          onPersonalize={() => { }}
          onUseOriginal={() => { }}
        />

        <p className="type-caption text-fg-neutral-tertiary">
          상태: {resolution}
        </p>
      </div>
    </div>
  );
}

export const InVerdictCard: Story = {
  name: "대체 가능 — 보유 여부 응답",
  render: () => <InVerdictCardDemo />,
};

export const MissingButOmittable: Story = {
  name: "없어요 + 생략 가능",
  render: () => <InVerdictCardDemo initial="dont_have" canOmit />,
};

export const MissingAndRequired: Story = {
  name: "없어요 + 대체재 필요",
  render: () => <InVerdictCardDemo initial="dont_have" canOmit={false} />,
};

export const OmissionUnknown: Story = {
  name: "없어요 + 생략 여부 판단 불가",
  render: () => <InVerdictCardDemo initial="dont_have" canOmit={null} />,
};
