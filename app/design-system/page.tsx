"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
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
      <h2 className="text-xs font-bold tracking-widest uppercase text-muted-foreground border-b border-border pb-2">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      {label && <p className="text-xs text-muted-foreground">{label}</p>}
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

// ─── Design System Page ───────────────────────────────────────────────────────

export default function DesignSystemPage() {
  const [inputValue, setInputValue] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-5 py-10 space-y-12">

        {/* Header */}
        <div>
          <p className="text-xs font-bold tracking-widest uppercase text-muted-foreground mb-1">밥핏 · Design System</p>
          <h1 className="text-2xl font-bold">Design System</h1>
          <p className="text-sm text-muted-foreground mt-1">
            shadcn/ui · radix-maia · preset bJxy4cpE · Warm Stone · Pretendard Variable
          </p>
        </div>

        {/* ── Button ── */}
        <Section title="Button">
          <Row label="Variants">
            <Button variant="default">Default</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="link">Link</Button>
            <Button variant="brand">Brand (custom)</Button>
          </Row>

          <Row label="Sizes">
            <Button variant="default" size="xs">XSmall</Button>
            <Button variant="default" size="sm">Small</Button>
            <Button variant="default" size="default">Default</Button>
            <Button variant="default" size="lg">Large</Button>
          </Row>

          <Row label="Icon sizes">
            <Button variant="outline" size="icon-xs"><Plus /></Button>
            <Button variant="outline" size="icon-sm"><Plus /></Button>
            <Button variant="outline" size="icon"><Plus /></Button>
            <Button variant="outline" size="icon-lg"><Plus /></Button>
          </Row>

          <Row label="With icons">
            <Button variant="brand" size="lg">
              <Download />
              이미지 저장하기
            </Button>
            <Button variant="outline" size="default">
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
            <Button variant="brand" disabled>
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              로딩 중…
            </Button>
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
              <Button variant="outline" size="lg" className="w-full">
                원본 레시피 저장하기
              </Button>
            </div>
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

        {/* ── Card ── */}
        <Section title="Card">
          <Row label="Default size">
            <Card className="w-full">
              <CardHeader>
                <CardTitle>간단 김치볶음밥</CardTitle>
                <CardDescription>냉장고 속 김치로 뚝딱 만드는 한 끼</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  재료: 밥, 김치, 햄, 달걀, 참기름, 간장, 대파, 식용유
                </p>
              </CardContent>
              <CardFooter className="border-t gap-2">
                <Button variant="brand" size="sm">저장하기</Button>
                <Button variant="outline" size="sm">취소</Button>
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
                <Button variant="outline">다이얼로그 열기</Button>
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
                    <label className="text-xs font-medium text-muted-foreground">재료명</label>
                    <Input placeholder="예: 햄, 김치, 달걀…" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">수량</label>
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
                        <p className="text-xs text-muted-foreground">{item.desc}</p>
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
          <div className="space-y-4">
            {[
              { token: "radius-none", value: "0px",    cls: "rounded-none",  usage: "모서리 없는 영역" },
              { token: "radius-xs",   value: "4px",    cls: "rounded-xs",    usage: "체크박스, 작은 인디케이터" },
              { token: "radius-sm",   value: "8px",    cls: "rounded-sm",    usage: "배지, 태그" },
              { token: "radius-md",   value: "12px",   cls: "rounded-md",    usage: "작은 버튼, 썸네일" },
              { token: "radius-lg",   value: "16px",   cls: "rounded-lg",    usage: "기본 버튼, 입력창, 선택 영역" },
              { token: "radius-xl",   value: "24px",   cls: "rounded-xl",    usage: "카드, 모달, 바텀시트, 업로드 영역" },
              { token: "radius-full", value: "9999px", cls: "rounded-full",  usage: "칩, 원형 버튼, 토글" },
            ].map(({ token, value, cls, usage }) => (
              <div key={token} className="flex items-center gap-4">
                <div className={`w-16 h-10 bg-primary shrink-0 ${cls}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium font-mono">{token}</p>
                  <p className="text-xs text-muted-foreground">{value} · {usage}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2">
            <p className="text-xs text-muted-foreground">Component mapping</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="brand" size="lg">Brand (lg · 16px)</Button>
              <Button variant="outline" size="sm">Secondary sm (md · 12px)</Button>
              <Button variant="outline" size="icon"><Plus /></Button>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <Badge variant="default">badge (sm · 8px)</Badge>
              <Badge variant="essential">essential</Badge>
              <span className="px-3 py-1 rounded-full bg-muted text-xs text-muted-foreground">chip / full</span>
            </div>
          </div>
        </Section>

        {/* ── Color Tokens ── */}
        <Section title="Color Tokens">
          <Row label="Semantic palette">
            {[
              { name: "background", cls: "bg-background border" },
              { name: "foreground", cls: "bg-foreground" },
              { name: "card", cls: "bg-card border" },
              { name: "primary", cls: "bg-primary" },
              { name: "secondary", cls: "bg-secondary" },
              { name: "muted", cls: "bg-muted" },
              { name: "accent", cls: "bg-accent" },
              { name: "destructive", cls: "bg-destructive/20" },
              { name: "border", cls: "bg-border" },
            ].map(({ name, cls }) => (
              <div key={name} className="flex flex-col items-center gap-1">
                <div className={`w-10 h-10 rounded-lg ${cls}`} />
                <span className="text-xs text-muted-foreground">{name}</span>
              </div>
            ))}
          </Row>

          <Row label="Stone scale (primary family)">
            {["foreground","primary","muted-foreground","muted","secondary","border","input","background"].map((token) => (
              <div key={token} className="flex flex-col items-center gap-1">
                <div className={`w-10 h-10 rounded-lg bg-${token} border border-border`} />
                <span className="text-xs text-muted-foreground leading-tight text-center" style={{maxWidth:"52px"}}>{token}</span>
              </div>
            ))}
          </Row>
        </Section>

        {/* ── Typography ── */}
        <Section title="Typography">
          <div className="space-y-3">
            <div>
              <p className="text-xs text-muted-foreground mb-1">2xl / bold — 헤드라인</p>
              <p className="text-2xl font-bold">저장한 레시피, 내게 딱 맞게.</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">xl / black — 브랜드명</p>
              <p className="text-xl font-black text-foreground tracking-tight">밥핏</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">base / semibold — 섹션 타이틀</p>
              <p className="text-base font-semibold">재료 판정</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">sm / regular — 본문</p>
              <p className="text-sm text-foreground leading-relaxed">
                없거나 못 먹는 재료만 선택해 주세요. 선택하지 않은 재료는 있는 것으로 판단해요.
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">xs — 보조 텍스트</p>
              <p className="text-xs text-muted-foreground">
                ⚠️ &apos;못 먹어요&apos;는 기호상 제외 요청이며 알레르기·질환 안전 판정이 아니에요.
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">xs / bold / widest — 섹션 레이블</p>
              <p className="text-xs font-bold tracking-widest uppercase text-muted-foreground">재료</p>
            </div>
          </div>
        </Section>

      </div>
    </div>
  );
}
