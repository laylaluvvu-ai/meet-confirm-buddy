import { createFileRoute, Link } from "@tanstack/react-router";
import { QrCode, ScanLine, UserCheck, Sparkles, ArrowLeft, Check, Heart, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "دعوة — دعوات تليق بمناسبتك" },
      {
        name: "description",
        content:
          "صمّم دعوات زفافك، شاركها مع أحبتك، وتابع تأكيد الحضور في مكان واحد.",
      },
      { property: "og:title", content: "دعوة — دعوات تليق بمناسبتك" },
      { property: "og:description", content: "دعوات أنيقة وتنظيم أسهل لحضور مناسبتك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-background/90">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:px-8">
          <Link to="/" className="flex w-fit min-w-0 items-center gap-2 text-primary" aria-label="دعوة — الرئيسية">
            <Sparkles className="size-5 shrink-0" />
            <span className="font-serif text-3xl font-bold">دعوة</span>
          </Link>
          <nav aria-label="القائمة الرئيسية" className="flex items-center gap-2">
            <Button asChild variant="ghost"><Link to="/auth">تسجيل الدخول</Link></Button>
            <Button asChild className="hidden sm:inline-flex"><Link to="/auth">ابدأ الآن <ArrowLeft /></Link></Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="grid items-center gap-10 py-12 md:grid-cols-2 md:gap-16 md:py-20">
          <div className="min-w-0">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm text-primary"><Heart className="size-4" /> لكل مناسبة، دعوة تليق بها</p>
            <h1 className="font-serif text-5xl leading-[1.4] text-primary sm:text-6xl lg:text-7xl">كل دعوة بداية<br /><span className="text-gold">لحظة جميلة.</span></h1>
            <p className="mt-5 max-w-md text-base leading-8 text-muted-foreground sm:text-lg">من أول دعوة إلى استقبال آخر ضيف. صمّمي دعوتك، شاركيها مع أحبتك، وتابعي الحضور بهدوء… في مكان واحد.</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button asChild size="lg"><Link to="/auth">أنشئ دعواتك <ArrowLeft /></Link></Button>
              <Button asChild variant="outline" size="lg"><a href="#how-it-works">كيف تعمل دعوة؟</a></Button>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-primary" /> دعوات بباركود أو بدونه</span>
              <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-primary" /> تأكيد حضور اختياري</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md px-5 py-8 sm:px-8" aria-label="معاينة توضيحية لدعوة زفاف">
            <div className="absolute inset-0 rounded-[3rem] bg-secondary/65" />
            <div className="absolute inset-x-10 inset-y-8 rotate-6 rounded-t-[9rem] rounded-b-2xl border border-primary/15 bg-gold-soft/60" />
            <div className="paper-shadow relative rounded-t-[9rem] rounded-b-2xl border border-border bg-card px-7 pb-9 pt-12 text-center sm:px-10">
              <p className="text-xs text-muted-foreground">معاينة توضيحية</p>
              <Heart className="mx-auto my-6 size-8 stroke-1 text-primary" />
              <p className="font-serif text-xl text-muted-foreground">بكل الحب، ندعوكم إلى</p>
              <p className="mt-3 font-serif text-5xl leading-relaxed text-primary">ليلة تجمع<br />الأحبة</p>
              <div className="gold-divider mx-auto my-6 max-w-40"><Sparkles className="size-4" /></div>
              <p className="text-sm text-muted-foreground">وجودكم أجمل تفاصيل فرحتنا</p>
              <div className="mt-7 flex items-center justify-center gap-2 rounded-xl bg-secondary px-3 py-3 text-sm text-primary"><Mail className="size-4" /> دعوة زفاف</div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-6 border-t border-border pb-16 pt-10">
          <div className="mb-8 text-center"><p className="text-sm text-gold">تفاصيل أقل، فرحة أكثر</p><h2 className="mt-2 font-serif text-3xl text-primary sm:text-4xl">من الدعوة إلى اللقاء، بكل سهولة</h2></div>
          <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: QrCode,
              title: "دعوتك، بطريقتك",
              text: "ارفعي تصميمك، أضيفي أسماء المدعوين، واختاري دعوات بباركود أو رابطًا موحّدًا.",
            },
            {
              icon: UserCheck,
              title: "كل الردود في مكان واحد",
              text: "تابعي تأكيد الحضور والمرافقين بسهولة، أو اختاري دعوة للعرض فقط دون طلب رد.",
            },
            {
              icon: ScanLine,
              title: "استقبال أكثر ترتيبًا",
              text: "امسحي باركود الدعوة عند الوصول وتابعي دخول ضيوفك من صفحة المسح.",
            },
          ].map((f, index) => (
            <div
              key={f.title}
              className="rounded-2xl border border-border bg-card p-6 sm:p-7"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-primary"><f.icon className="size-5" /></div>
                <span className="text-sm text-muted-foreground">0{index + 1}</span>
              </div>
              <h3 className="text-lg font-bold text-primary">{f.title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{f.text}</p>
            </div>
          ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-5 py-6 text-center text-sm text-muted-foreground">
        دعوة · لفرحتكم، ولمن تحبّون
      </footer>
    </div>
  );
}
