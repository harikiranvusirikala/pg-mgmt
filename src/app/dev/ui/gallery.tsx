"use client";

import { ChevronDownIcon, IndianRupeeIcon, InboxIcon, PencilIcon, PlusIcon, Trash2Icon, UsersIcon } from "lucide-react";
import Link from "next/link";
import type * as React from "react";
import { toast } from "sonner";
import { ThemeMenu, ThemeSegmented } from "@/components/theme/theme-menu";
import { Badge } from "@/components/ui/badge";
import { DateText, EmptyState, FoodMark, Money, PageHeader, StatCard } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { describedBy, Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox, RadioGroup, RadioGroupItem, Separator, Switch, Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/misc";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SWATCHES = ["background", "card", "muted", "accent", "primary", "secondary", "destructive", "success", "warning", "border", "input", "ring", "veg", "nonveg"];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4" aria-labelledby={`s-${title}`}>
      <h2 id={`s-${title}`} className="text-lg font-semibold tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

function PaymentForm() {
  return (
    <div className="grid gap-4">
      <Field label="Tenant" htmlFor="pay-tenant">
        <NativeSelect id="pay-tenant" defaultValue="t2">
          <option value="t2">Sai Teja Reddy · Room 501 · owes ₹8,500</option>
          <option value="t4">Mohammed Irfan · Room 503 · owes ₹17,000</option>
        </NativeSelect>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (₹)" htmlFor="pay-amount" hint="Defaults to what they owe">
          <Input id="pay-amount" inputMode="decimal" defaultValue="8500" {...describedBy("pay-amount", { hint: true })} />
        </Field>
        <Field label="Paid on" htmlFor="pay-date">
          <Input id="pay-date" type="date" defaultValue="2026-12-10" />
        </Field>
      </div>
      <Field label="Method" htmlFor="pay-method">
        <NativeSelect id="pay-method" defaultValue="upi">
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
          <option value="bank">Bank transfer</option>
          <option value="other">Other</option>
        </NativeSelect>
      </Field>
      <Field label="UPI reference" htmlFor="pay-ref" error="Enter the 12-digit UPI reference, or leave it empty">
        <Input id="pay-ref" defaultValue="4521" {...describedBy("pay-ref", { error: true })} />
      </Field>
    </div>
  );
}

export function Gallery() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-10 px-4 py-8 pb-24">
      <PageHeader
        title="Design gallery"
        description="Every building block in Day and Night. Invented data only."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/dev/app">Open the mock app</Link>
            </Button>
            <ThemeMenu />
          </>
        }
      />
      <div className="max-w-sm">
        <ThemeSegmented />
      </div>

      <Section title="Colours">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
          {SWATCHES.map((name) => (
            <div key={name} className="grid gap-1.5">
              <div className="h-12 rounded-lg border" style={{ background: `var(--${name})` }} />
              <span className="text-xs text-muted-foreground">{name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type">
        <div className="grid gap-2">
          <p className="text-3xl font-semibold tracking-tight">Sri Sai Residency</p>
          <p className="text-2xl font-semibold tracking-tight">Page heading</p>
          <p className="text-lg font-semibold">Section heading</p>
          <p>Body text: 38 tenants are eating dinner tonight; the cook sees the count on the Kitchen link.</p>
          <p className="text-sm text-muted-foreground">Secondary text, hints and descriptions.</p>
          <p className="text-2xl font-semibold tabular-nums">
            <Money paise={12500000} /> <span className="text-base font-normal text-muted-foreground">collected in November</span>
          </p>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-2">
          <Button>
            <IndianRupeeIcon /> Record payment
          </Button>
          <Button variant="secondary">Check in</Button>
          <Button variant="outline">
            <PencilIcon /> Edit
          </Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="destructive">
            <Trash2Icon /> Delete PG
          </Button>
          <Button variant="destructive-outline">Check out</Button>
          <Button variant="link">See all</Button>
          <Button disabled>Saving…</Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Add">
                <PlusIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Add</TooltipContent>
          </Tooltip>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Small</Button>
          <Button>Default</Button>
          <Button size="lg">Large</Button>
        </div>
      </Section>

      <Section title="Badges and food marks">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Owner</Badge>
          <Badge variant="secondary">Admin</Badge>
          <Badge variant="outline">Tenant</Badge>
          <Badge variant="success">Paid up</Badge>
          <Badge variant="warning">Waiting</Badge>
          <Badge variant="destructive">Overdue</Badge>
          <Badge variant="muted">Past</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <FoodMark plan="veg" label />
          <FoodMark plan="nonVeg" label />
          <FoodMark plan="none" label />
          <span className="text-sm text-muted-foreground">
            · without words: <FoodMark plan="veg" /> <FoodMark plan="nonVeg" />
          </span>
        </div>
      </Section>

      <Section title="Form fields">
        <Card>
          <CardContent className="grid gap-5 md:grid-cols-2">
            <PaymentForm />
            <div className="grid content-start gap-5">
              <Field label="Room" htmlFor="room" hint="Full rooms can't be chosen">
                <NativeSelect id="room" defaultValue="501">
                  <option value="501">501 (3/4)</option>
                  <option value="502" disabled>
                    502 (4/4), full
                  </option>
                  <option value="503">503 (2/4)</option>
                </NativeSelect>
              </Field>
              <div className="grid gap-3">
                <Label>Food plan</Label>
                <RadioGroup defaultValue="veg" aria-label="Food plan">
                  {(["veg", "nonVeg", "none"] as const).map((plan) => (
                    <Label key={plan} className="font-normal">
                      <RadioGroupItem value={plan} />
                      <FoodMark plan={plan} label />
                    </Label>
                  ))}
                </RadioGroup>
              </div>
              <Label className="font-normal">
                <Switch defaultChecked /> Continuous stay
              </Label>
              <Label className="font-normal">
                <Checkbox /> Send a WhatsApp receipt
              </Label>
              <Field label="Notes" htmlFor="notes">
                <Textarea id="notes" placeholder="Anything the other admins should know" />
              </Field>
            </div>
          </CardContent>
        </Card>
      </Section>

      <Section title="Cards and numbers">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Beds filled" value="41 / 48" detail="7 vacant" icon={UsersIcon} />
          <StatCard label="Collected this month" value={<Money paise={31250000} />} tone="success" />
          <StatCard label="Dues" value={<Money paise={3000050} />} detail="3 tenants" tone="destructive" />
          <StatCard label="Next due" value={<DateText date="2026-12-15" year={false} />} detail="Ravi Kumar" />
        </div>
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Receipt SSR-2026-0042</CardTitle>
            <CardDescription>
              Paid on <DateText date="2026-12-10" /> by UPI
            </CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            <Money paise={850000} />
          </CardContent>
          <CardFooter>
            <Button variant="outline" size="sm">
              Print
            </Button>
            <Button variant="secondary" size="sm">
              Share on WhatsApp
            </Button>
          </CardFooter>
        </Card>
      </Section>

      <Section title="Dialogs, sheets, menus and toasts">
        <div className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button>Record payment…</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record a payment</DialogTitle>
                <DialogDescription>A receipt number is issued when you save.</DialogDescription>
              </DialogHeader>
              <PaymentForm />
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button onClick={() => toast.success("Payment recorded", { description: "Receipt SSR-2026-0042", action: { label: "Undo", onClick: () => {} } })}>
                    Save payment
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive-outline">Delete PG…</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Sri Sai Residency?</DialogTitle>
                <DialogDescription>Rooms, tenants, payments and receipts are deleted for everyone. Type the PG&apos;s name to confirm.</DialogDescription>
              </DialogHeader>
              <Input aria-label="Confirm the PG's name" placeholder="Sri Sai Residency" />
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">
                    Cancel
                  </Button>
                </DialogClose>
                <Button variant="destructive" disabled>
                  Delete PG
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Sheet from the side</Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Check in Vamsi Krishna</SheetTitle>
                <SheetDescription>On computers, forms open beside the list.</SheetDescription>
              </SheetHeader>
              <SheetBody>
                <PaymentForm />
              </SheetBody>
              <SheetFooter>
                <Button>Check in</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Sheet from the bottom</Button>
            </SheetTrigger>
            <SheetContent side="bottom">
              <SheetHeader>
                <SheetTitle>Skip a meal</SheetTitle>
                <SheetDescription>On phones, short forms rise from the bottom.</SheetDescription>
              </SheetHeader>
              <SheetBody className="grid gap-2">
                {["Breakfast", "Lunch", "Dinner"].map((m) => (
                  <Label key={m} className="min-h-11 rounded-lg border px-3 font-normal">
                    <Checkbox /> {m}
                  </Label>
                ))}
              </SheetBody>
              <SheetFooter>
                <Button>Save</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                Options <ChevronDownIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent aria-label="Options for Ravi Kumar">
              <DropdownMenuLabel>Ravi Kumar</DropdownMenuLabel>
              <DropdownMenuItem>Move room…</DropdownMenuItem>
              <DropdownMenuItem>Change rent…</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Check out…</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="secondary" onClick={() => toast("Kitchen link copied")}>
            Toast
          </Button>
          <Button variant="secondary" onClick={() => toast.error("Couldn't save", { description: "Check your connection and try again." })}>
            Error toast
          </Button>
        </div>
      </Section>

      <Section title="Tabs">
        <Tabs defaultValue="current">
          <TabsList>
            <TabsTrigger value="current">Current</TabsTrigger>
            <TabsTrigger value="waiting">
              Waiting <Badge variant="warning">2</Badge>
            </TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
          </TabsList>
          <TabsContent value="current" className="text-sm text-muted-foreground">
            31 tenants staying.
          </TabsContent>
          <TabsContent value="waiting" className="text-sm text-muted-foreground">
            2 tenants waiting for a room.
          </TabsContent>
          <TabsContent value="past" className="text-sm text-muted-foreground">
            14 tenants have left.
          </TabsContent>
        </Tabs>
      </Section>

      <Section title="Empty states and loading">
        <div className="grid gap-4 md:grid-cols-2">
          <EmptyState icon={InboxIcon} title="No payments yet" description="Payments you record appear here, newest first." action={<Button size="sm">Record payment</Button>} />
          <Card>
            <CardContent className="grid gap-3">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-64" />
              <Separator />
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-9 rounded-full" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </Section>
    </div>
  );
}
