import type { Db, ObjectId } from "mongodb";
import type { IsoDate } from "@/domain/dates";
import type { Paise } from "@/domain/money";
import type { StaffRole } from "@/domain/roles";
import type { ChargeKind, FoodPlan, FoodPlanChange, MealCutoffs, MealName, RentChange, RentRules } from "@/domain/types";

/** The documents in MongoDB (ARCHITECTURE.md §5). Every collection but Better Auth's carries pgId. */
export interface UserDoc {
  _id: ObjectId;
  name: string;
  email: string;
  image?: string | null;
}

export interface PgDoc {
  _id: ObjectId;
  name: string;
  address?: string;
  timeZone: string;
  rentRules: RentRules;
  mealCutoffs: MealCutoffs;
  upi?: { id: string; payeeName: string };
  receiptCode: string;
  receiptCounter: number;
  /** The Join and Kitchen links' tokens (§7). Stored, so admins can show a link again; a new token retires the old link. */
  joinToken?: string;
  kitchenToken?: string;
  createdAt: Date;
  createdBy: ObjectId;
  deletedAt?: Date;
}

export interface MembershipDoc {
  _id: ObjectId;
  pgId: ObjectId;
  userId: ObjectId;
  role: StaffRole;
  addedBy: ObjectId;
  createdAt: Date;
}

export interface InviteDoc {
  _id: ObjectId;
  pgId: ObjectId;
  email: string;
  emailKey: string;
  role: "admin";
  invitedBy: ObjectId;
  createdAt: Date;
  expiresAt: Date;
}

export interface RoomDoc {
  _id: ObjectId;
  pgId: ObjectId;
  roomNo: string;
  floor: string;
  capacity: number;
  defaultRent?: Paise;
  comments?: string;
  createdOn: IsoDate;
  /** Always present: MongoDB's partial indexes can't test for a missing field (`$exists: false`). */
  archived: boolean;
  archivedOn?: IsoDate;
  /** Written by check-ins and moves inside their transaction, so two of them for the last bed conflict. */
  touchedAt?: Date;
  createdAt: Date;
}

export interface TenantDoc {
  _id: ObjectId;
  pgId: ObjectId;
  name: string;
  email?: string;
  emailKey?: string;
  phone?: string;
  foodPlans: FoodPlanChange[];
  joinedVia: "link" | "admin";
  dismissedAt?: Date;
  notes?: string;
  createdAt: Date;
}

export interface StayDoc {
  _id: ObjectId;
  pgId: ObjectId;
  tenantId: ObjectId;
  startDate: IsoDate;
  endDate?: IsoDate;
  rooms: { roomId: ObjectId; from: IsoDate; to?: IsoDate }[];
  rent: RentChange[];
  deposit: Paise;
  continuousStay: boolean;
  plannedEndDate?: IsoDate;
  createdAt: Date;
}

export interface MealSkipDoc {
  _id: ObjectId;
  pgId: ObjectId;
  tenantId: ObjectId;
  date: IsoDate;
  meal: MealName;
  by: ObjectId;
  createdAt: Date;
}

export interface AbsenceDoc {
  _id: ObjectId;
  pgId: ObjectId;
  tenantId: ObjectId;
  from: IsoDate;
  to?: IsoDate;
  by: ObjectId;
  createdAt: Date;
}

export interface ChargeDoc {
  _id: ObjectId;
  pgId: ObjectId;
  tenantId: ObjectId;
  stayId: ObjectId;
  kind: ChargeKind;
  amount: Paise;
  dueDate: IsoDate;
  description: string;
  by: ObjectId;
  createdAt: Date;
  voidedAt?: Date;
  voidReason?: string;
}

/** One user's own settings, across PGs. `_id` is the user's id. */
export interface UserSettingsDoc {
  _id: ObjectId;
  /** The phone tab bar after Today, in order (src/components/shell/nav.ts). */
  phoneTabs?: string[];
  updatedAt: Date;
}

export type PaymentMethod = "cash" | "upi" | "bank" | "other";

export interface PaymentDoc {
  _id: ObjectId;
  pgId: ObjectId;
  tenantId: ObjectId;
  stayId: ObjectId;
  direction: "in" | "out";
  amount: Paise;
  method: PaymentMethod;
  paidOn: IsoDate;
  reference?: string;
  note?: string;
  receiptNo: string;
  by: ObjectId;
  createdAt: Date;
  voidedAt?: Date;
  voidReason?: string;
}

export type { FoodPlan };

export function collections(db: Db) {
  return {
    users: db.collection<UserDoc>("users"),
    pgs: db.collection<PgDoc>("pgs"),
    memberships: db.collection<MembershipDoc>("memberships"),
    invites: db.collection<InviteDoc>("invites"),
    rooms: db.collection<RoomDoc>("rooms"),
    tenants: db.collection<TenantDoc>("tenants"),
    stays: db.collection<StayDoc>("stays"),
    mealSkips: db.collection<MealSkipDoc>("mealSkips"),
    absences: db.collection<AbsenceDoc>("absences"),
    charges: db.collection<ChargeDoc>("charges"),
    payments: db.collection<PaymentDoc>("payments"),
    userSettings: db.collection<UserSettingsDoc>("userSettings"),
  };
}
