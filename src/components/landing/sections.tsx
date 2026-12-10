import {
  BedDoubleIcon,
  Building2Icon,
  ChartColumnIcon,
  ChefHatIcon,
  ChevronDownIcon,
  EyeOffIcon,
  IndianRupeeIcon,
  LinkIcon,
  LockIcon,
  MapPinIcon,
  MoonStarIcon,
  SmartphoneIcon,
  UserPlusIcon,
  UsersIcon,
  UtensilsIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type * as React from "react";
import { Suspense } from "react";
import { SignInButton, SignInError } from "@/components/auth/sign-in-button";
import { ThemeMenu } from "@/components/theme/theme-menu";
import { FAQ } from "./content";
import { KitchenPreview, PhoneToday, ReceiptPreview, ReminderPreview } from "./previews";

function Logo() {
  return (
    <span className="flex size-9 items-center justify-center rounded-lg bg-brand text-primary-foreground shadow-sm">
      <Building2Icon className="size-5" aria-hidden />
    </span>
  );
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
      <div className="grid max-w-2xl gap-3">
        <h2 id={`${id}-title`} className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h2>
        {intro && <p className="text-lg text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

export function LandingHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-5 py-4 sm:px-8">
      <Logo />
      <span className="flex-1 font-semibold">PG Manager</span>
      <ThemeMenu />
    </header>
  );
}

export function Hero() {
  return (
    <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:pt-16">
      <div className="grid gap-6">
        <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">
          <span className="text-brand">PG Manager</span>
        </h1>
        <p className="max-w-xl text-2xl font-medium tracking-tight text-balance sm:text-3xl">Run your paying-guest accommodation from your phone.</p>
        <p className="max-w-xl text-lg text-muted-foreground">
          Rooms and beds, tenants who join with a link, rent with receipts and WhatsApp reminders, and a daily meal count the cook can open without signing in.
        </p>
        <div className="grid gap-3">
          <SignInButton />
          <Suspense>
            <SignInError />
          </Suspense>
          <p className="text-sm text-muted-foreground">Free, with no ads. Sign in with your Google account to create your PG.</p>
        </div>
      </div>
      <figure className="grid gap-3">
        <PhoneToday />
        <figcaption className="sr-only">
          The Today page on a phone: beds filled, tonight&apos;s dinner count, dues and people waiting for a room, and today&apos;s meals with Veg and Non-Veg counts.
        </figcaption>
      </figure>
    </div>
  );
}

const STEPS: { title: string; text: string }[] = [
  { title: "Create your PG", text: "Sign in with Google, name your PG and add its rooms floor by floor, with the beds in each." },
  { title: "Share the Join link", text: "Tenants open it, sign in, and give their phone number and food plan. Or add them yourself." },
  { title: "Check in and collect rent", text: "Give each tenant a bed. Rent falls due on its own; record payments and send receipts." },
];

export function HowItWorks() {
  return (
    <Section id="how" title="Set up in an evening" intro="Three steps from nothing to a running PG.">
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="grid content-start gap-3 rounded-xl border bg-card p-5 shadow-xs">
            <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-brand text-sm font-semibold text-primary-foreground">
              {i + 1}
            </span>
            <h3 className="text-lg font-semibold">{step.title}</h3>
            <p className="text-muted-foreground">{step.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: BedDoubleIcon, title: "Rooms and beds", text: "Rooms by floor, who is in each bed, and which beds are free." },
  { icon: UserPlusIcon, title: "Tenants", text: "From joining to check-out: moving rooms, notice, and the waiting list." },
  { icon: UtensilsIcon, title: "Meals", text: "Breakfast, lunch and dinner counts, with skips, time away and cut-offs." },
  { icon: IndianRupeeIcon, title: "Rent and receipts", text: "Dues, part payments, deposits, extra charges, and a receipt for each payment." },
  { icon: ChartColumnIcon, title: "Today and reports", text: "What needs doing today, and how beds, meals and collections trend." },
  { icon: UsersIcon, title: "Your team", text: "Invite a manager or partner as admin. Run several PGs from one account." },
  { icon: SmartphoneIcon, title: "Works like an app", text: "Add it to your home screen in Chrome or Safari. Made for phones first." },
  { icon: MoonStarIcon, title: "Day and night", text: "A light and a dark look, or whichever your phone is using." },
];

export function Features() {
  return (
    <Section id="features" title="Everything a PG runs on" intro="One place for the things that usually live in a notebook, a calculator and a dozen WhatsApp chats.">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-4 rounded-xl border bg-card p-4 shadow-xs sm:grid sm:content-start sm:gap-2 sm:p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="grid gap-1">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Spotlights() {
  const items: { icon: LucideIcon; title: string; text: string; picture: React.ReactNode; caption: string }[] = [
    {
      icon: ChefHatIcon,
      title: "The cook's own link",
      text: "No app and no sign-in: the Kitchen link shows how many Veg and Non-Veg plates each meal needs, today and tomorrow. No names or money.",
      picture: <KitchenPreview />,
      caption: "The Kitchen link: breakfast, lunch and dinner, each with Veg, Non-Veg and total counts.",
    },
    {
      icon: LinkIcon,
      title: "Reminders that write themselves",
      text: "One tap opens WhatsApp with a polite reminder, the amount due and your UPI ID. You read it and press send.",
      picture: <ReminderPreview />,
      caption: "A tenant's dues with a Remind on WhatsApp button, and the message it writes.",
    },
    {
      icon: IndianRupeeIcon,
      title: "A receipt for every rupee",
      text: "Each payment gets a numbered receipt to print or share. Tenants pay you straight from their UPI app; the app keeps the record.",
      picture: <ReceiptPreview />,
      caption: "A receipt: its number, the amount, who paid, when and how.",
    },
  ];
  return (
    <Section id="spotlights" title="Made for how PGs really work">
      <div className="grid gap-8 lg:grid-cols-3">
        {items.map(({ icon: Icon, title, text, picture, caption }) => (
          <figure key={title} className="grid content-start gap-4">
            {picture}
            <figcaption className="grid gap-2">
              <span className="sr-only">{caption}</span>
              <h3 className="flex items-center gap-2 text-lg font-semibold">
                <Icon className="size-5 text-primary" aria-hidden /> {title}
              </h3>
              <p className="text-muted-foreground">{text}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}

const PRIVACY: { icon: LucideIcon; text: string }[] = [
  { icon: LockIcon, text: "Each PG's data is seen only by its owner and the admins they invite. A tenant sees only their own stay and payments." },
  { icon: EyeOffIcon, text: "No ads, and no trackers after you sign in. Only this page counts visits." },
  { icon: ChefHatIcon, text: "The cook's link shows counts, never names, phone numbers or money, and you can replace it at any time." },
  { icon: IndianRupeeIcon, text: "No payment gateway: money goes from your tenant's UPI app straight to yours." },
  { icon: MapPinIcon, text: "Stored in India, in Mumbai." },
];

export function Privacy() {
  return (
    <Section id="privacy" title="Your tenants' details stay yours">
      <ul className="grid gap-4 md:grid-cols-2">
        {PRIVACY.map(({ icon: Icon, text }) => (
          <li key={text} className="flex gap-3">
            <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Faq() {
  return (
    <Section id="faq" title="Questions">
      <div className="grid max-w-3xl divide-y rounded-xl border bg-card shadow-xs">
        {FAQ.map(({ question, answer }) => (
          <details key={question} className="group px-5 py-1">
            <summary className="flex cursor-pointer list-none items-center gap-3 py-3 font-medium pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{question}</span>
              <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="pb-4 text-muted-foreground">{answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}

export function GetStarted() {
  return (
    <section aria-labelledby="start-title" className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
      <div className="grid justify-items-start gap-4 rounded-2xl border bg-brand-wash p-8 shadow-sm sm:p-10">
        <h2 id="start-title" className="text-3xl font-semibold tracking-tight">
          Ready when you are
        </h2>
        <p className="max-w-xl text-lg text-muted-foreground">Create your PG in a minute. Your tenants and your cook don&apos;t need to install anything.</p>
        <SignInButton label="Continue with Google" />
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-6 text-sm text-muted-foreground sm:px-8">
        <span className="flex items-center gap-2 font-medium text-foreground">
          <Building2Icon className="size-4 text-primary" aria-hidden /> PG Manager
        </span>
        <span>For paying-guest accommodation in India.</span>
      </div>
    </footer>
  );
}
