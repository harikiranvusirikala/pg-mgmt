"use client";

import { BarChart } from "@/components/charts/bar-chart";
import { formatMoney } from "@/domain/money";

/** Collections per month: a bar chart with rupee labels (formatting can't be passed from the server). */
export function MoneyAxis({ title, labels, values }: { title: string; labels: string[]; values: number[] }) {
  return <BarChart title={title} labels={labels} values={values} format={(paise) => formatMoney(Math.round(paise / 100) * 100)} />;
}
