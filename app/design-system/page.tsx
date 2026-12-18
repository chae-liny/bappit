"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { pastelPalette } from "@/lib/color-palette";
import { SemanticColors } from "@/components/SemanticColors";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SelectionButtonGroup, type SelectionValue } from "@/components/ui/selection-button-group";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Download, Settings2, Plus, Trash2, ArrowRight, Sparkles, ChevronRight,
} from "lucide-react";

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xs font-bold tracking-widest uppercase text-fg-neutral-muted border-b border-stroke-neutral-muted pb-2">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      {label && <p className="text-xs text-fg-neutral-muted">{label}</p>}
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

// ─── Design System Page ───────────────────────────────────────────────────────

export default function DesignSystemPage() {
  const [inputValue, setInputValue] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [ingredientChoice, setIngredientChoice] = useState<SelectionValue | null>(null);

  return (
    <div className="min-h-screen bg-bg-layer-default">
      <div className="max-w-2xl mx-auto px-6 py-10 space-y-12">

        {/* Header */}
        <div>
          <p className="text-xs font-bold tracking-widest uppercase text-fg-neutral-muted mb-1">밥핏 · Design System</p>
          <h1 className="type-title-1">Design System</h1>
          <p className="type-body-2 text-fg-neutral-muted mt-1">
            Warm Stone · Pretendard Variable · shadcn/ui
          </p>
        </div>

        {/* ── Button ── */}
        <Section title="Button">
          <Row label="Variants">
            <Button variant="default">Default</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="link">Link</Button>
            <Button variant="brand">Brand (custom)</Button>
          </Row>

          <Row label="Sizes">
            <Button variant="default" size="xs">XSmall</Button>
            <Button variant="default" size="sm">Small</Button>
            <Button variant="default" size="md">Default</Button>
            <Button variant="default" size="lg">Large</Button>
          </Row>

          <Row label="Icon sizes">
            <Button variant="secondary" size="icon-xs"><Plus /></Button>
            <Button variant="secondary" size="icon-sm"><Plus /></Button>
            <Button variant="secondary" size="icon"><Plus /></Button>
            <Button variant="secondary" size="icon-lg"><Plus /></Button>
          </Row>

          <Row label="With icons">
            <Button variant="brand" size="lg">
              <Download />
              이미지 저장하기
            </Button>
            <Button variant="secondary" size="md">
              <Settings2 />
              내 재료에 맞게 바꾸기
            </Button>
            <Button variant="default">
              내 레시피 확인하기
              <ArrowRight />
            </Button>
          </Row>

          <Row label="States">
            <Button variant="default" disabled>Disabled</Button>
            <Button variant="brand" size="lg" loading loadingText="정리 중…">내 재료에 맞춰 정리하기</Button>
            <Button variant="brand" size="lg" loading loadingText="이미지 저장 중…">이미지 저장하기</Button>
            <Button variant="destructive">
              <Trash2 />
              삭제
            </Button>
          </Row>

          <Row label="Full width">
            <div className="w-full space-y-2">
              <Button variant="brand" size="lg" className="w-full font-semibold">
                레시피 불러오기
              </Button>
              <Button variant="secondary" size="lg" className="w-full">
                원본 레시피 저장하기
              </Button>
            </div>
          </Row>
        </Section>

        <Section title="Ingredient Choice">
          <Row label="Secondary · 선택 시 Inside 2px Stroke · Focus Ring 유지">
            <div className="w-full max-w-sm">
              <SelectionButtonGroup value={ingredientChoice} onChange={setIngredientChoice} />
            </div>
          </Row>
        </Section>

        <Section title="Spinner">
          <Row label="16px 기본 · 20px CTA / Toast · Foreground 상속">
            <Spinner />
            <Spinner className="size-5 text-fg-neutral-muted" />
          </Row>
        </Section>

        {/* ── Badge ── */}
        <Section title="Badge">
          <Row label="Default variants">
            <Badge variant="default">Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="destructive">Destructive</Badge>
            <Badge variant="ghost">Ghost</Badge>
          </Row>

          <Row label="Custom (verdict states)">
            <Badge variant="essential">꼭 필요해요</Badge>
            <Badge variant="substitute">대체 가능해요</Badge>
            <Badge variant="optional">없어도 돼요</Badge>
            <Badge variant="uncertain">판단 불가</Badge>
            <Badge variant="method_change">조리법 변경</Badge>
          </Row>

          <Row label="With icons">
            <Badge variant="default"><Sparkles />AI 맞춤</Badge>
            <Badge variant="essential"><Trash2 />필수</Badge>
          </Row>
        </Section>

        {/* ── Input ── */}
        <Section title="Input">
          <Row label="Default">
            <Input
              placeholder="재료명을 입력하세요"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="max-w-xs"
            />
          </Row>

          <Row label="With value">
            <Input
              defaultValue="김치볶음밥"
              className="max-w-xs"
            />
          </Row>

          <Row label="Disabled">
            <Input
              placeholder="비활성화 상태"
              disabled
              className="max-w-xs"
            />
          </Row>

          <Row label="Invalid">
            <Input
              placeholder="오류 상태"
              aria-invalid="true"
              className="max-w-xs"
            />
          </Row>

          <Row label="Small (h-8, 재료 수량 입력용)">
            <Input
              placeholder="재료명"
              className="h-8 text-sm max-w-40"
            />
            <Input
              placeholder="수량"
              className="h-8 text-sm max-w-24"
            />
          </Row>
        </Section>

        <Section title="Textarea">
          <Row label="Error · stroke-critical">
            <Textarea aria-invalid="true" defaultValue="잘못된 내용" className="max-w-xs" />
          </Row>
        </Section>

        {/* ── Card ── */}
        <Section title="Card">
          <Row label="Default size">
            <Card className="w-full">
              <CardHeader>
                <CardTitle>간단 김치볶음밥</CardTitle>
                <CardDescription>냉장고 속 김치로 뚝딱 만드는 한 끼</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-fg-neutral-muted">
                  재료: 밥, 김치, 햄, 달걀, 참기름, 간장, 대파, 식용유
                </p>
              </CardContent>
              <CardFooter className="border-t gap-2">
                <Button variant="brand" size="sm">저장하기</Button>
                <Button variant="secondary" size="sm">취소</Button>
              </CardFooter>
            </Card>
          </Row>

          <Row label="Small size">
            <Card size="sm" className="w-full">
              <CardHeader>
                <CardTitle>레시피 카드 (sm)</CardTitle>
                <CardDescription>compact padding variant</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="essential">꼭 필요해요</Badge>
                  <Badge variant="substitute">대체 가능해요</Badge>
                  <Badge variant="optional">없어도 돼요</Badge>
                </div>
              </CardContent>
            </Card>
          </Row>

          <Row label="With action slot">
            <Card className="w-full">
              <CardHeader>
                <CardTitle>판정 결과</CardTitle>
                <CardDescription>재료 대체 가능 여부를 확인했어요</CardDescription>
                <div data-slot="card-action">
                  <Badge variant="substitute">대체 가능해요</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm">햄 대신 베이컨을 사용하면 비슷한 짠맛을 낼 수 있어요.</p>
              </CardContent>
            </Card>
          </Row>
        </Section>

        {/* ── Dialog ── */}
        <Section title="Dialog">
          <Row label="Basic dialog">
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="secondary">다이얼로그 열기</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>재료 편집</DialogTitle>
                  <DialogDescription>
                    재료명과 수량을 수정할 수 있어요. 변경 후 저장을 눌러주세요.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-fg-neutral-muted">재료명</label>
                    <Input placeholder="예: 햄, 김치, 달걀…" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-fg-neutral-muted">수량</label>
                    <Input placeholder="예: 80g, 1개, 1/2컵…" />
                  </div>
                </div>
                <DialogFooter showCloseButton>
                  <Button variant="brand" onClick={() => setDialogOpen(false)}>
                    저장하기
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog>
              <DialogTrigger asChild>
                <Button variant="brand">
                  <Sparkles />
                  판정 시작
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>재료 판정 결과</DialogTitle>
                  <DialogDescription>
                    AI가 각 재료의 대체 가능 여부를 분석했어요.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                  {[
                    { name: "햄", verdict: "substitute" as const, label: "대체 가능해요", desc: "베이컨으로 대체 가능해요." },
                    { name: "달걀", verdict: "optional" as const, label: "없어도 돼요", desc: "선택 토핑이에요." },
                    { name: "참기름", verdict: "essential" as const, label: "꼭 필요해요", desc: "핵심 향 재료예요." },
                  ].map((item) => (
                    <div key={item.name} className="flex items-start gap-3">
                      <Badge variant={item.verdict}>{item.label}</Badge>
                      <div>
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-fg-neutral-muted">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <DialogFooter showCloseButton>
                  <Button variant="brand">
                    내 레시피 확인하기
                    <ChevronRight />
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </Row>
        </Section>

        {/* ── Radius ── */}
        <Section title="Radius">
          <div className="space-y-2">
            {[
              { token: "radius-none", value: "0px", cls: "rounded-none", usage: "모서리 없는 영역" },
              { token: "radius-xs", value: "4px", cls: "rounded-xs", usage: "체크박스, 작은 인디케이터" },
              { token: "radius-sm", value: "8px", cls: "rounded-sm", usage: "배지, 태그" },
              { token: "radius-md", value: "12px", cls: "rounded-md", usage: "작은 버튼, 썸네일" },
              { token: "radius-lg", value: "16px", cls: "rounded-lg", usage: "기본 버튼, 입력창, 선택 영역" },
              { token: "radius-xl", value: "24px", cls: "rounded-xl", usage: "카드, 모달, 바텀시트, 업로드 영역" },
              { token: "radius-full", value: "9999px", cls: "rounded-full", usage: "칩, 원형 버튼, 토글" },
            ].map(({ token, value, cls, usage }) => (
              <div key={token} className="flex items-center gap-4">
                <div className={`w-16 h-10 bg-bg-brand-solid shrink-0 ${cls}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium font-mono">{token}</p>
                  <p className="text-xs text-fg-neutral-muted">{value} · {usage}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4
           space-y-2">
            <p className="text-xs text-fg-neutral-muted">Component mapping</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="brand" size="lg">Brand (lg · 16px)</Button>
              <Button variant="secondary" size="sm">Secondary sm (md · 12px)</Button>
              <Button variant="secondary" size="icon"><Plus /></Button>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <Badge variant="default">badge (sm · 8px)</Badge>
              <Badge variant="essential">essential</Badge>
              <span className="px-3.5 py-1 rounded-full h-10 inline-flex items-center border-[1.5px] border-stroke-neutral-muted bg-bg-layer-default text-xs text-fg-neutral">chip (미선택)</span>
              <span className="px-3.5 py-1 rounded-full h-10 inline-flex items-center border-[1.5px] border-stroke-brand-weak bg-bg-brand-weak text-xs text-fg-neutral">chip (선택)</span>
            </div>
          </div>
        </Section>

        {/* ── Atomic Palette ── */}
        <Section title="Atomic Palette">
          <Row label="Gray (00–900)">
            <div className="w-full space-y-1">
              {[
                { step: "00", hex: "#FFFFFF" },
                { step: "100", hex: "#F2F2F2" },
                { step: "200", hex: "#E9E9E9" },
                { step: "300", hex: "#D4D4D4" },
                { step: "400", hex: "#A3A3A3" },
                { step: "500", hex: "#6F6F6F" },
                { step: "600", hex: "#555555" },
                { step: "700", hex: "#3D3D3D" },
                { step: "800", hex: "#171717" },
                { step: "900", hex: "#000000" },
              ].map(({ step, hex }) => (
                <div key={step} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded shrink-0 border border-stroke-neutral-muted" style={{ backgroundColor: hex }} />
                  <span className="type-label font-mono text-fg-neutral w-16">gray-{step}</span>
                  <span className="type-body-2 font-mono text-fg-neutral-muted">{hex}</span>
                </div>
              ))}
            </div>
          </Row>
          {Object.entries(pastelPalette).map(([family, stops]) => (
            <Row key={family} label={`${family} (100–900${family === "red" || family === "amber" ? " + vivid" : ""})`}>
              <div className="w-full space-y-1">
                {stops.map(({ step, hex }) => (
                  <div key={step} className="flex items-center gap-3">
                    <div className="size-8 rounded shrink-0 border border-stroke-neutral-muted" style={{ backgroundColor: `var(--palette-${family}-${step})` }} />
                    <span className="type-label font-mono text-fg-neutral w-24">{family}-{step}</span>
                    <span className="type-body-2 font-mono text-fg-neutral-muted">{hex}</span>
                  </div>
                ))}
              </div>
            </Row>
          ))}
        </Section>

        <Section title="Semantic Colors">
          <SemanticColors />
        </Section>

        {/* ── Typography ── */}
        <Section title="Typography">
          <div className="space-y-3">
            {[
              { label: "Brand — 앱 이름 전용", cls: "text-xl font-black tracking-tight", sample: "밥핏" },
              { label: "type-title-1 — 700/24px 페이지 타이틀", cls: "type-title-1", sample: "저장한 레시피, 내게 딱 맞게." },
              { label: "type-heading-1 — 600/20px 섹션 제목", cls: "type-heading-1", sample: "레시피 분석 결과" },
              { label: "type-heading-2 — 600/18px 카드 서브타이틀", cls: "type-heading-2", sample: "재료 선택" },
              { label: "type-heading-3 — 600/16px 서브 섹션", cls: "type-heading-3", sample: "재료 목록" },
              { label: "type-body-1 — 400/16px 긴 설명", cls: "type-body-1", sample: "없거나 못 먹는 재료만 선택해 주세요." },
              { label: "type-body-2 — 400/14px 재료·단계 본문", cls: "type-body-2", sample: "재료를 손질하고 적당한 크기로 자릅니다." },
              { label: "type-label — 600/14px 버튼·레이블", cls: "type-label", sample: "없어요 · 못 먹어요" },
              { label: "type-caption — 400/12px 보조 설명", cls: "type-caption text-fg-neutral-muted", sample: "출처: 밥핏 레시피 데이터베이스" },
              { label: "type-caption-strong — 600/12px 강조 캡션", cls: "type-caption-strong", sample: "JPEG · PNG · WebP · 최대 5MB" },
              { label: "type-recipe-ingredient — 600/13px 레시피 카드 재료명", cls: "type-recipe-ingredient", sample: "양파 · 마늘 · 올리브오일" },
              { label: "type-recipe-body — 400/13px 레시피 카드 조리 본문", cls: "type-recipe-body", sample: "재료를 손질하고 적당한 크기로 자릅니다." },
              { label: "Label Caps — xs/bold/widest/uppercase 섹션 레이블", cls: "text-xs font-bold tracking-widest uppercase text-fg-neutral-muted", sample: "재료" },
            ].map(({ label, cls, sample }) => (
              <div key={label}>
                <p className="text-xs text-fg-neutral-muted mb-0.5">{label}</p>
                <p className={cls}>{sample}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* ── Shadow Foundation ── */}
        <Section title="Shadow Foundation">
          <div className="w-full space-y-6">
            {[
              {
                token: "shadow-bottom",
                cssVar: "--shadow-bottom",
                x: 0, y: -4, blur: 16, spread: 0, opacity: "8%",
                usage: "하단 고정 CTA 영역",
                shadow: "0 -4px 16px 0 rgba(0,0,0,0.08)",
              },
              {
                token: "shadow-recipe-card",
                cssVar: "--shadow-recipe-card",
                x: 0, y: 2, blur: 12, spread: 0, opacity: "10%",
                usage: "흰색 화면 위 레시피 카드",
                shadow: "var(--shadow-recipe-card)",
              },
              {
                token: "shadow-floating",
                cssVar: "--shadow-floating",
                x: 0, y: 4, blur: 16, spread: 0, opacity: "12%",
                usage: "토스트 및 플로팅 요소",
                shadow: "0 4px 16px 0 rgba(0,0,0,0.12)",
              },
              {
                token: "shadow-overlay",
                cssVar: "--shadow-overlay",
                x: 0, y: 8, blur: 32, spread: 0, opacity: "16%",
                usage: "모달 및 다이얼로그",
                shadow: "0 8px 32px 0 rgba(0,0,0,0.16)",
              },
            ].map(({ token, cssVar, x, y, blur, spread, opacity, usage, shadow }) => (
              <div key={token} className="flex items-start gap-6 p-4 bg-bg-neutral-muted rounded-lg">
                <div
                  className="w-20 h-16 bg-bg-layer-default rounded-lg shrink-0"
                  style={{ boxShadow: shadow }}
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="type-label font-mono text-fg-neutral">{token}</p>
                  <p className="type-caption font-mono text-fg-neutral-subtle">{cssVar}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1">
                    <span className="type-caption text-fg-neutral-muted">X: {x}px</span>
                    <span className="type-caption text-fg-neutral-muted">Y: {y}px</span>
                    <span className="type-caption text-fg-neutral-muted">Blur: {blur}px</span>
                    <span className="type-caption text-fg-neutral-muted">Spread: {spread}px</span>
                    <span className="type-caption text-fg-neutral-muted">Color: palette-gray-900 · {opacity}</span>
                  </div>
                  <p className="type-caption text-fg-neutral-muted">{usage}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

      </div>
    </div>
  );
}
