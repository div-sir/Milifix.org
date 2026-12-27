import { describe, expect, it } from "vitest";
import { japanHolidays } from "../src/lib/holidays";

const dates = (year: number): string =>
  [...japanHolidays(year).keys()].map((d) => d.slice(5)).join(" ");

describe("Japanese national holidays", () => {
  it("matches the published calendars, including substitute and in-between days", () => {
    expect(dates(2026)).toBe(
      "01-01 01-12 02-11 02-23 03-20 04-29 05-03 05-04 05-05 05-06 07-20 08-11 09-21 09-22 09-23 10-12 11-03 11-23",
    );
    expect(dates(2027)).toBe(
      "01-01 01-11 02-11 02-23 03-21 03-22 04-29 05-03 05-04 05-05 07-19 08-11 09-20 09-23 10-11 11-03 11-23",
    );
    expect(japanHolidays(2026).get("2026-05-06")).toBe("補假");
    expect(japanHolidays(2026).get("2026-09-22")).toBe("國民休日");
  });
});
