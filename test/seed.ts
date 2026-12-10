// The invented test PG (BUILD_PLAN "How we work → Test data"): floor 5, rooms 501–512 with 4 beds
// each, and tenants whose histories cover a room move, a rent change, a partial payment, a deposit
// refund, someone who left and came back, people waiting for a room, notice, skips and time away.
// Dates count back from `today`, so the PG always looks current. Built only through the
// repositories, so it follows the same rules as the app. Used by `npm run seed` and its test.
import { addDays, type IsoDate } from "@/domain/dates";
import type { Database } from "@/server/db";
import { addAbsence, setSkip } from "@/server/repositories/meals";
import { recordPayment, releaseDeposit } from "@/server/repositories/money";
import { createPg, updatePgGeneral } from "@/server/repositories/pgs";
import { addRooms, listRooms } from "@/server/repositories/rooms";
import { changeStayRent, checkIn, checkOutStay, moveStay, setContinuousStay } from "@/server/repositories/stays";
import { createTenant } from "@/server/repositories/tenants";
import { addMonths } from "@/domain/rent";
import { DEFAULT_RENT_RULES, type FoodPlan } from "@/domain/types";

export const SEED_PG_NAME = "Sri Sai Residency (demo)";

const RENT = 650000; // ₹6,500
const DEPOSIT = 1000000; // ₹10,000

/** Every rent due date from `start` up to `today` (joining-date rent: the same day each month). */
function dueDates(start: IsoDate, today: IsoDate): IsoDate[] {
  const dates: IsoDate[] = [];
  for (let i = 0, d = start; d <= today; d = addMonths(start, ++i)) dates.push(d);
  return dates;
}

/** Creates the PG, owned by `ownerId`, and returns its id. */
export async function seedDemoPg(database: Database, ownerId: string, today: IsoDate): Promise<string> {
  const { db } = database;
  const pgId = await createPg(database, { name: SEED_PG_NAME, address: "Road No. 5, Madhapur, Hyderabad" }, ownerId);
  await updatePgGeneral(db, pgId, { name: SEED_PG_NAME, address: "Road No. 5, Madhapur, Hyderabad", upi: { id: "srisai@okaxis", payeeName: "Sri Sai Residency" } });
  const roomNos = Array.from({ length: 12 }, (_, i) => String(501 + i));
  await addRooms(db, pgId, { floor: "5", roomNos, capacity: 4, defaultRent: RENT }, addDays(today, -400));
  const rooms = Object.fromEntries((await listRooms(db, pgId)).map((r) => [r.roomNo, r.id]));

  const pay = (tenantId: string, amount: number, paidOn: IsoDate, method: "cash" | "upi" | "bank" = "upi", direction: "in" | "out" = "in") =>
    recordPayment(database, pgId, { tenantId, direction, amount, method, paidOn }, ownerId, today);

  /** A tenant checked in on `start`, who paid the deposit and every rent on time unless `unpaid` (the last n rents). */
  async function resident(name: string, phone: string, foodPlan: FoodPlan, room: string, start: IsoDate, { rent = RENT, unpaid = 0, method = "upi" as "cash" | "upi" | "bank" } = {}) {
    const tenantId = await createTenant(db, pgId, { name, phone, foodPlan }, start);
    const stayId = await checkIn(database, pgId, tenantId, { roomId: rooms[room], startDate: start, rent, deposit: DEPOSIT }, ownerId);
    await pay(tenantId, DEPOSIT, start, method);
    const dues = dueDates(start, today);
    for (const date of dues.slice(0, dues.length - unpaid)) await pay(tenantId, rent, date, method);
    return { tenantId, stayId };
  }

  // Settled residents, filling most beds.
  const people: [string, string, FoodPlan, string, number][] = [
    ["Ravi Kumar", "9848012345", "veg", "501", 180],
    ["Karthik Iyer", "9700011223", "veg", "502", 160],
    ["Naveen Chowdary", "9393939393", "none", "502", 140],
    ["Suresh Babu", "9811122233", "nonVeg", "504", 210],
    ["Anil Reddy", "9822233344", "nonVeg", "504", 95],
    ["Kiran Teja", "9833344455", "veg", "505", 120],
    ["Vikram Singh", "9844455566", "nonVeg", "505", 60],
    ["Harsha Vardhan", "9855566677", "veg", "506", 300],
    ["Rohit Nair", "9866677788", "nonVeg", "506", 45],
    ["Sandeep Goud", "9877788899", "nonVeg", "507", 230],
    ["Manoj Patil", "9888899900", "veg", "507", 75],
    ["Ajay Kumar", "9899900011", "nonVeg", "508", 130],
    ["Praveen Rao", "9900011122", "veg", "509", 85],
    ["Srinivas Murthy", "9911122233", "nonVeg", "510", 250],
    ["Lokesh Varma", "9922233344", "veg", "511", 35],
    ["Chaitanya Raju", "9933344455", "nonVeg", "512", 110],
  ];
  const settled = [];
  for (const [name, phone, food, room, daysAgo] of people) settled.push(await resident(name, phone, food, room, addDays(today, -daysAgo), { method: daysAgo % 3 === 0 ? "cash" : "upi" }));

  // A partial payment: last month's rent only partly paid.
  const saiTeja = await resident("Sai Teja Reddy", "9000054321", "nonVeg", "501", addDays(today, -75), { unpaid: 1 });
  await pay(saiTeja.tenantId, 400000, addDays(today, -10), "upi");

  // A room move: from 502 to 503 a month ago.
  const arjun = await resident("Arjun Varma", "9123456780", "nonVeg", "502", addDays(today, -90));
  await moveStay(database, pgId, arjun.stayId, rooms["503"], addDays(today, -30));

  // A rent change, and two months unpaid since.
  const irfan = await resident("Mohammed Irfan", "9988776655", "nonVeg", "503", addDays(today, -150), { rent: 600000, unpaid: 2 });
  await changeStayRent(db, pgId, irfan.stayId, 700000, addDays(today, -60));

  // Left with the deposit refunded, then came back to another room.
  const deepakStart = addDays(today, -260);
  const deepakEnd = addDays(today, -140);
  const deepak = await createTenant(db, pgId, { name: "Deepak Rao", phone: "9444413579", foodPlan: "veg" }, deepakStart);
  const firstStay = await checkIn(database, pgId, deepak, { roomId: rooms["508"], startDate: deepakStart, rent: RENT, deposit: DEPOSIT }, ownerId);
  await pay(deepak, DEPOSIT, deepakStart, "bank");
  for (const date of dueDates(deepakStart, addDays(deepakEnd, -1))) await pay(deepak, RENT, date, "bank");
  await checkOutStay(db, pgId, firstStay, deepakEnd);
  const { refund } = await releaseDeposit(db, pgId, deepak, DEFAULT_RENT_RULES, deepakEnd, ownerId);
  if (refund > 0) await pay(deepak, refund, deepakEnd, "bank", "out");
  const backOn = addDays(today, -40);
  await checkIn(database, pgId, deepak, { roomId: rooms["509"], startDate: backOn, rent: RENT, deposit: DEPOSIT }, ownerId);
  await pay(deepak, DEPOSIT, backOn, "bank");
  for (const date of dueDates(backOn, today)) await pay(deepak, RENT, date, "bank");

  // Gave notice: leaving in three weeks.
  const pranav = await resident("Pranav Joshi", "8888812121", "veg", "510", addDays(today, -200));
  await setContinuousStay(db, pgId, pranav.stayId, false, DEFAULT_RENT_RULES, today, addDays(today, 21));

  // Waiting for a room (joined, not checked in).
  await createTenant(db, pgId, { name: "Vamsi Krishna", phone: "9555567890", foodPlan: "nonVeg" }, addDays(today, -3));
  await createTenant(db, pgId, { name: "Rahul Sharma", phone: "9666624680", foodPlan: "veg" }, addDays(today, -1));

  // Meals: a few skips tomorrow, and someone away for a week from tomorrow.
  const tomorrow = addDays(today, 1);
  await setSkip(db, pgId, settled[0].tenantId, tomorrow, "lunch", true, ownerId);
  await setSkip(db, pgId, settled[3].tenantId, tomorrow, "dinner", true, ownerId);
  await setSkip(db, pgId, saiTeja.tenantId, tomorrow, "breakfast", true, ownerId);
  await addAbsence(db, pgId, settled[5].tenantId, tomorrow, addDays(today, 7), ownerId);

  return pgId;
}
