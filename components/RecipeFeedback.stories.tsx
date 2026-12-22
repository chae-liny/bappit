import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RecipeFeedback } from "./RecipeFeedback";

const meta: Meta<typeof RecipeFeedback> = {
  title: "Components/Recipe Feedback",
  component: RecipeFeedback,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "레시피 카드 외부의 피드백 UI입니다. 좋았어요/아쉬웠어요 버튼은 inline-grid grid-cols-2로 동일 너비를 유지합니다. 버튼 클릭 시 평가를 즉시 저장하고 바텀시트를 엽니다. 바텀시트에서 칩 선택 및 서술형 의견 작성 후 보내기를 누르면 상세 피드백이 저장됩니다.",
      },
    },
  },
  decorators: [(Story) => <div className="max-w-md"><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof RecipeFeedback>;

export const Default: Story = {};
export const WithSubstitutes: Story = {
  args: { hasSubstitutes: true },
};
export const NoSubstitutes: Story = {
  args: { hasSubstitutes: false },
};
