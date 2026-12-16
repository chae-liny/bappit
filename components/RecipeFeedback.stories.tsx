import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RecipeFeedback } from "./RecipeFeedback";

const meta: Meta<typeof RecipeFeedback> = {
  title: "Components/Recipe Feedback",
  component: RecipeFeedback,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "레시피 카드 외부의 피드백 UI입니다. 평가 버튼은 선택 시 흰색 bg-layer-default와 stroke-brand-solid Inside 2px Stroke를 사용합니다. 의견 입력창은 공통 Textarea를 사용하며 기본 테두리는 stroke-neutral-muted 1px, 포커스 테두리는 stroke-brand-solid 2px입니다. 위쪽 화살표 보내기 버튼은 입력창 안쪽 오른쪽 아래에 배치합니다. 유효한 의견이 있으면 브랜드 버튼으로 활성화되고, 공백만 있거나 전송 중이면 비활성화됩니다. 실제 화면은 전송 연결 전이므로 완료 상태로 전환되지 않습니다. Submitted는 향후 전송 성공 상태의 미리보기입니다.",
      },
    },
  },
  decorators: [(Story) => <div className="max-w-md"><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof RecipeFeedback>;

export const Default: Story = {};
export const PositiveSelected: Story = { args: { initialRating: "positive" } };
export const NegativeSelected: Story = { args: { initialRating: "negative" } };
export const Input: Story = {
  args: { initialRating: "positive", initialOpinion: "재료를 바꾸는 방법이 이해하기 쉬웠어요." },
};
export const WhitespaceOnly: Story = {
  args: { initialRating: "positive", initialOpinion: " \n " },
};
export const Submitted: Story = {
  args: { initialRating: "positive", initialSubmitted: true },
};
