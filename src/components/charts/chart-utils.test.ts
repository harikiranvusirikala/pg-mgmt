import { expect, it } from "vitest";
import { niceTicks } from "./chart-utils";

it("ticks the y-axis in round, whole steps up to at least the largest value", () => {
  expect(niceTicks(0)).toEqual([0, 1]);
  expect(niceTicks(2)).toEqual([0, 1, 2]);
  expect(niceTicks(7)).toEqual([0, 2, 4, 6, 8]);
  expect(niceTicks(37)).toEqual([0, 10, 20, 30, 40]);
  expect(niceTicks(120)).toEqual([0, 50, 100, 150]);
  expect(niceTicks(200000, 2)).toEqual([0, 100000, 200000]);
  expect(niceTicks(230000, 2)).toEqual([0, 200000, 400000]);
});
