import { describe, expect, it } from "vitest";
import { cutoffLabel, cutoffMoment, formatTime, mealAround, eaters, foodPlanAt, foodPlanChangeNote, foodPlanEffectiveFrom, foodPlanOn, isMealOpen, latestFoodPlan, nextFoodPlan, withFoodPlanChange, mealCounts, tenantCanChange, type MealFacts } from "./meals";
import { DEFAULT_CUTOFFS, type StayFacts, type TenantFacts } from "./types";

const ist = (local: string) => new Date(`${local}+05:30`);
const tenant = (id: string, plan: TenantFacts["foodPlans"][number]["plan"], more: TenantFacts["foodPlans"] = []): TenantFacts => ({
  id,
  name: id,
  foodPlans: [{ from: "2026-01-01", plan }, ...more],
});
const stay = (tenantId: string, startDate: string, endDate: string | null = null): StayFacts => ({
  id: `s-${tenantId}`,
  tenantId,
  startDate,
  endDate,
  rooms: [{ roomId: "501", from: startDate }],
  rent: [{ from: startDate, amount: 500000 }],
  deposit: 0,
  continuousStay: true,
});

describe("cut-offs", () => {
  it("close breakfast the night before, lunch and dinner the same day (IST)", () => {
    expect(cutoffMoment("2026-12-10", "breakfast", DEFAULT_CUTOFFS).toISOString()).toBe("2026-12-09T16:30:00.000Z");
    expect(cutoffMoment("2026-12-10", "lunch", DEFAULT_CUTOFFS).toISOString()).toBe("2026-12-10T03:30:00.000Z");
    expect(isMealOpen("2026-12-10", "dinner", DEFAULT_CUTOFFS, ist("2026-12-10T15:59"))).toBe(true);
    expect(isMealOpen("2026-12-10", "dinner", DEFAULT_CUTOFFS, ist("2026-12-10T16:00"))).toBe(false);
  });

  it("work across midnight and month ends", () => {
    expect(isMealOpen("2027-01-01", "breakfast", DEFAULT_CUTOFFS, ist("2026-12-31T21:59"))).toBe(true);
    expect(isMealOpen("2027-01-01", "breakfast", DEFAULT_CUTOFFS, ist("2026-12-31T22:00"))).toBe(false);
  });

  it("let tenants change meals up to 60 days ahead, never the past", () => {
    const now = ist("2026-12-10T10:00");
    expect(tenantCanChange("2026-12-10", "lunch", DEFAULT_CUTOFFS, now)).toBe(false);
    expect(tenantCanChange("2026-12-10", "dinner", DEFAULT_CUTOFFS, now)).toBe(true);
    expect(tenantCanChange("2027-02-08", "lunch", DEFAULT_CUTOFFS, now)).toBe(true);
    expect(tenantCanChange("2027-02-09", "lunch", DEFAULT_CUTOFFS, now)).toBe(false);
  });

  it("start a food-plan change at the next meal still open (owner request)", () => {
    // Default cut-offs: breakfast 10 PM the day before, lunch 9 AM, dinner 4 PM.
    expect(foodPlanEffectiveFrom(ist("2026-12-10T08:00"), DEFAULT_CUTOFFS)).toEqual({ date: "2026-12-10", meal: "lunch" });
    expect(foodPlanEffectiveFrom(ist("2026-12-10T12:20"), DEFAULT_CUTOFFS)).toEqual({ date: "2026-12-10", meal: "dinner" });
    expect(foodPlanEffectiveFrom(ist("2026-12-10T17:00"), DEFAULT_CUTOFFS)).toEqual({ date: "2026-12-11", meal: "breakfast" });
    expect(foodPlanEffectiveFrom(ist("2026-12-10T22:30"), DEFAULT_CUTOFFS)).toEqual({ date: "2026-12-11", meal: "lunch" });
  });
});

describe("food plans", () => {
  it("change on their dates (a change with no meal starts at breakfast)", () => {
    const t = tenant("a", "veg", [{ from: "2026-12-11", plan: "nonVeg" }]);
    expect(foodPlanOn(t, "2026-12-10")).toBe("veg");
    expect(foodPlanOn(t, "2026-12-11")).toBe("nonVeg");
    expect(foodPlanOn(t, "2025-06-01")).toBe("veg"); // before the first record: the first plan
  });

  it("change from a meal: earlier meals that day keep the old plan", () => {
    const t = tenant("a", "veg", [{ from: "2026-12-13", meal: "dinner", plan: "nonVeg" }]);
    expect(foodPlanAt(t, "2026-12-13", "breakfast")).toBe("veg");
    expect(foodPlanAt(t, "2026-12-13", "lunch")).toBe("veg");
    expect(foodPlanAt(t, "2026-12-13", "dinner")).toBe("nonVeg");
    expect(foodPlanAt(t, "2026-12-14", "breakfast")).toBe("nonVeg");
  });

  it("count the cook's meals by each meal's plan", () => {
    const facts: MealFacts = { tenants: [tenant("a", "veg", [{ from: "2026-12-13", meal: "dinner", plan: "nonVeg" }])], stays: [stay("a", "2026-12-01")], skips: [], absences: [] };
    expect(eaters(facts, "2026-12-13", "lunch").map((e) => e.plan)).toEqual(["veg"]);
    expect(eaters(facts, "2026-12-13", "dinner").map((e) => e.plan)).toEqual(["nonVeg"]);
  });

  it("store a change from a meal, or drop a pending one changed back", () => {
    const plans = [{ from: "2026-12-01", plan: "veg" as const }];
    const changed = withFoodPlanChange(plans, { from: "2026-12-13", meal: "dinner", plan: "nonVeg" });
    expect(changed).toEqual([...plans, { from: "2026-12-13", meal: "dinner", plan: "nonVeg" }]);
    expect(withFoodPlanChange(changed, { from: "2026-12-13", meal: "lunch", plan: "veg" })).toEqual(plans);
  });
});

describe("meal counts", () => {
  const facts: MealFacts = {
    tenants: [tenant("veg1", "veg"), tenant("veg2", "veg"), tenant("nv1", "nonVeg"), tenant("nv2", "nonVeg"), tenant("none", "none"), tenant("gone", "veg"), tenant("new", "nonVeg"), tenant("waiting", "veg")],
    stays: [stay("veg1", "2026-11-01"), stay("veg2", "2026-11-01"), stay("nv1", "2026-11-01"), stay("nv2", "2026-11-01"), stay("none", "2026-11-01"), stay("gone", "2026-11-01", "2026-12-10"), stay("new", "2026-12-10")],
    skips: [{ tenantId: "veg2", date: "2026-12-10", meal: "lunch" }],
    absences: [
      { tenantId: "nv2", from: "2026-12-09", to: "2026-12-10" },
      { tenantId: "nv1", from: "2026-12-12", to: null },
    ],
  };

  it("count who's staying, with a food plan, not skipped and not away", () => {
    expect(mealCounts(facts, "2026-12-10")).toEqual([
      { meal: "breakfast", veg: 2, nonVeg: 2, total: 4 },
      { meal: "lunch", veg: 1, nonVeg: 2, total: 3 },
      { meal: "dinner", veg: 2, nonVeg: 2, total: 4 },
    ]);
  });

  it("leave out the day someone leaves, include the day someone arrives", () => {
    const names = eaters(facts, "2026-12-10", "dinner").map((e) => e.tenant.id);
    expect(names).toContain("new");
    expect(names).not.toContain("gone");
    expect(names).not.toContain("waiting");
  });

  it("treat paused meals as away from then on", () => {
    expect(eaters(facts, "2026-12-11", "lunch").map((e) => e.tenant.id)).toContain("nv1");
    expect(eaters(facts, "2027-03-01", "lunch").map((e) => e.tenant.id)).not.toContain("nv1");
    expect(eaters(facts, "2026-12-11", "lunch").map((e) => e.tenant.id)).toContain("nv2"); // back from a dated absence
  });
});

describe("cut-off labels", () => {
  it("say when choices close", () => {
    expect(formatTime("16:00")).toBe("4:00 PM");
    expect(formatTime("09:30")).toBe("9:30 AM");
    expect(formatTime("00:15")).toBe("12:15 AM");
    expect(formatTime("12:00")).toBe("12:00 PM");
    expect(cutoffLabel("breakfast", DEFAULT_CUTOFFS)).toBe("10:00 PM the day before");
    expect(cutoffLabel("dinner", DEFAULT_CUTOFFS)).toBe("4:00 PM");
  });
});

it("knows which meal the day is on, in India", () => {
  expect(mealAround(ist("2026-12-10T07:30"))).toBe("breakfast");
  expect(mealAround(ist("2026-12-10T12:00"))).toBe("lunch");
  expect(mealAround(ist("2026-12-10T19:00"))).toBe("dinner");
  expect(mealAround(new Date("2026-12-10T03:00:00Z"))).toBe("breakfast"); // 08:30 IST
});

describe("a food-plan change that hasn't started yet (owner report: saved Non-Veg still showed Veg)", () => {
  const changed = tenant("t", "veg", [{ from: "2026-12-13", meal: "dinner", plan: "nonVeg" }]);

  it("keeps today's plan until the change starts, and shows what comes next", () => {
    expect(foodPlanOn(changed, "2026-12-13")).toBe("veg");
    expect(nextFoodPlan(changed, "2026-12-13")).toEqual({ from: "2026-12-13", meal: "dinner", plan: "nonVeg" });
    expect(latestFoodPlan(changed, "2026-12-13")).toBe("nonVeg"); // what the edit form starts from
  });

  it("has nothing next once the change has started, or when nothing changes", () => {
    expect(nextFoodPlan(changed, "2026-12-14")).toBeNull();
    expect(latestFoodPlan(changed, "2026-12-14")).toBe("nonVeg");
    expect(nextFoodPlan(tenant("u", "veg"), "2026-12-13")).toBeNull();
  });

  it("says when a saved change starts", () => {
    expect(foodPlanChangeNote({ from: "2026-12-13", meal: "dinner", plan: "nonVeg" }, "2026-12-13")).toBe(" Non-Veg from today's dinner.");
    expect(foodPlanChangeNote({ from: "2026-12-14", meal: "breakfast", plan: "veg" }, "2026-12-13")).toBe(" Veg from tomorrow's breakfast.");
    expect(foodPlanChangeNote({ from: "2026-12-15", meal: "lunch", plan: "veg" }, "2026-12-13")).toBe(" Veg from lunch on Tue, 15 Dec.");
    expect(foodPlanChangeNote(null, "2026-12-13")).toBe("");
  });
});
