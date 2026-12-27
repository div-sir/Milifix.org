// 日本國定假日（国民の祝日）。照法律規則推算，不必每年更新；修法時才要改這裡。
import { addDays, ruleDates } from "./festivals";
import type { FestivalRule } from "./festivals";

const MONDAY = 1;
const RULES: [name: string, rule: FestivalRule][] = [
  ["元旦", { from: "01-01" }],
  ["成人之日", { month: 1, weekday: MONDAY, nth: 2 }],
  ["建國紀念日", { from: "02-11" }],
  ["天皇誕生日", { from: "02-23" }],
  ["昭和之日", { from: "04-29" }],
  ["憲法紀念日", { from: "05-03" }],
  ["綠之日", { from: "05-04" }],
  ["兒童之日", { from: "05-05" }],
  ["海之日", { month: 7, weekday: MONDAY, nth: 3 }],
  ["山之日", { from: "08-11" }],
  ["敬老之日", { month: 9, weekday: MONDAY, nth: 3 }],
  ["體育之日", { month: 10, weekday: MONDAY, nth: 2 }],
  ["文化之日", { from: "11-03" }],
  ["勤勞感謝之日", { from: "11-23" }],
];

/** 春分、秋分的近似公式，1980–2099 年適用；正式日期由政府於前一年 2 月公布 */
const equinox = (year: number, base: number): number =>
  Math.floor(base + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4);

const isSunday = (date: string): boolean =>
  new Date(`${date}T00:00:00Z`).getUTCDay() === 0;

/** 某一年的國定假日：日期 → 名稱 */
export function japanHolidays(year: number): Map<string, string> {
  const days = new Map(
    RULES.map(([name, rule]) => [ruleDates(rule, year).start, name]),
  );
  days.set(`${year}-03-${equinox(year, 20.8431)}`, "春分之日");
  days.set(`${year}-09-${equinox(year, 23.2488)}`, "秋分之日");
  const named = [...days.keys()].sort();
  // 夾在兩個假日中間的那天也放假
  for (const date of named) {
    const between = addDays(date, 1);
    if (
      !days.has(between) &&
      named.includes(addDays(date, 2)) &&
      !isSunday(between)
    )
      days.set(between, "國民休日");
  }
  // 遇到週日，補在之後第一個不是假日的日子
  for (const date of named.filter(isSunday)) {
    let next = addDays(date, 1);
    while (days.has(next)) next = addDays(next, 1);
    days.set(next, "補假");
  }
  return new Map([...days].sort(([a], [b]) => a.localeCompare(b)));
}
