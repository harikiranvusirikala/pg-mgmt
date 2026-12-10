import type { FoodPlan } from "@/components/ui/blocks";

/** Invented data for the design gallery (/dev). The layout is the owner's: floor 5, rooms 501–512, 4 beds each. */
export const MOCK_PG = { id: "demo", name: "Sri Sai Residency" };
export const MOCK_PGS = [MOCK_PG, { id: "demo-2", name: "Lakshmi Ladies Hostel" }];
export const MOCK_USER = { name: "Hari Kiran", email: "owner@example.com", image: null };
export const MOCK_TODAY = "2026-12-10";

export interface MockTenant {
  id: string;
  name: string;
  phone: string;
  room: string | null;
  food: FoodPlan;
  nextDue: string | null;
  duesPaise: number;
  overdueSince: string | null;
  continuousStay: boolean;
  leavingOn: string | null;
  status: "current" | "waiting" | "past";
}

export const MOCK_TENANTS: MockTenant[] = [
  { id: "t1", name: "Ravi Kumar", phone: "98480 12345", room: "501", food: "veg", nextDue: "2026-12-15", duesPaise: 0, overdueSince: null, continuousStay: true, leavingOn: null, status: "current" },
  { id: "t2", name: "Sai Teja Reddy", phone: "90000 54321", room: "501", food: "nonVeg", nextDue: "2026-12-05", duesPaise: 850000, overdueSince: "2026-12-05", continuousStay: true, leavingOn: null, status: "current" },
  { id: "t3", name: "Arjun Varma", phone: "91234 56780", room: "502", food: "nonVeg", nextDue: "2026-12-20", duesPaise: 0, overdueSince: null, continuousStay: false, leavingOn: "2026-12-20", status: "current" },
  { id: "t4", name: "Mohammed Irfan", phone: "99887 76655", room: "503", food: "nonVeg", nextDue: "2026-12-01", duesPaise: 1700000, overdueSince: "2026-11-01", continuousStay: true, leavingOn: null, status: "current" },
  { id: "t5", name: "Karthik Iyer", phone: "97000 11223", room: "503", food: "veg", nextDue: "2026-12-28", duesPaise: 0, overdueSince: null, continuousStay: true, leavingOn: null, status: "current" },
  { id: "t6", name: "Naveen Chowdary", phone: "93939 39393", room: "504", food: "none", nextDue: "2026-12-08", duesPaise: 450050, overdueSince: "2026-12-08", continuousStay: true, leavingOn: null, status: "current" },
  { id: "t7", name: "Pranav Joshi", phone: "88888 12121", room: "506", food: "veg", nextDue: "2026-12-31", duesPaise: 0, overdueSince: null, continuousStay: false, leavingOn: "2026-12-31", status: "current" },
  { id: "t8", name: "Vamsi Krishna", phone: "95555 67890", room: null, food: "nonVeg", nextDue: null, duesPaise: 0, overdueSince: null, continuousStay: true, leavingOn: null, status: "waiting" },
  { id: "t9", name: "Rahul Sharma", phone: "96666 24680", room: null, food: "veg", nextDue: null, duesPaise: 0, overdueSince: null, continuousStay: true, leavingOn: null, status: "waiting" },
  { id: "t10", name: "Deepak Rao", phone: "94444 13579", room: null, food: "veg", nextDue: null, duesPaise: 0, overdueSince: null, continuousStay: false, leavingOn: null, status: "past" },
];

export const MOCK_MEALS = [
  { meal: "Breakfast", veg: 19, nonVeg: 18, final: true, closes: "10:00 PM yesterday" },
  { meal: "Lunch", veg: 16, nonVeg: 15, final: true, closes: "9:00 AM" },
  { meal: "Dinner", veg: 20, nonVeg: 19, final: false, closes: "4:00 PM" },
];

export const MOCK_ROOMS = Array.from({ length: 12 }, (_, i) => ({
  roomNo: String(501 + i),
  capacity: 4,
  occupied: [2, 4, 3, 4, 4, 3, 4, 4, 2, 4, 3, 4][i],
}));
