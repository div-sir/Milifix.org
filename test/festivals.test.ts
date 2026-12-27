import { describe, expect, it } from "vitest";
import { FESTIVALS } from "../src/data/festivals";
import { shrineBySlug } from "../src/data/shrines";
import { festivalTimeline, fullTimeline } from "../src/lib/festival-list";
import {
  dateText,
  foldLine,
  googleCalendarUrl,
  occurrenceStatus,
  packLanes,
  ruleDates,
  toIcs,
} from "../src/lib/festivals";

describe("festival dates", () => {
  it("works out fixed, year-crossing and nth-weekday rules", () => {
    expect(ruleDates({ from: "07-24", to: "07-25" }, 2027)).toEqual({
      start: "2027-07-24",
      end: "2027-07-25",
    });
    expect(ruleDates({ from: "12-31", to: "01-01" }, 2026)).toEqual({
      start: "2026-12-31",
      end: "2027-01-01",
    });
    // 三社祭 2026 實際日期：5/15（五）–5/17（日）
    expect(ruleDates({ month: 5, weekday: 5, nth: 3, days: 3 }, 2026)).toEqual({
      start: "2026-05-15",
      end: "2026-05-17",
    });
    // 曲水之宴 2026 實際日期：3/1
    expect(ruleDates({ month: 3, weekday: 0, nth: 1 }, 2026).start).toBe(
      "2026-03-01",
    );
  });

  it("labels dates and countdowns", () => {
    expect(dateText("2027-07-24", "2027-07-25")).toBe("7/24（六）–7/25（日）");
    const o = { start: "2027-01-09", end: "2027-01-11" };
    expect(occurrenceStatus(o, "2027-01-07")).toBe("2 天後");
    expect(occurrenceStatus(o, "2027-01-08")).toBe("明天");
    expect(occurrenceStatus(o, "2027-01-10")).toBe("進行中");
    expect(occurrenceStatus(o, "2027-01-11")).toBe("今天最後一天");
    expect(occurrenceStatus(o, "2027-01-12")).toBeNull();
  });
});

describe("timeline lanes", () => {
  it("reuses a lane once it is free", () => {
    const bars = [
      { left: 0, width: 10 },
      { left: 5, width: 10 },
      { left: 10, width: 5 },
      { left: 14, width: 5 },
    ];
    expect(packLanes(bars)).toEqual([0, 1, 0, 2]);
  });
});

describe("festival data", () => {
  it("is well formed", () => {
    expect(new Set(FESTIVALS.map((f) => f.id)).size).toBe(FESTIVALS.length);
    for (const f of FESTIVALS) {
      expect(f.id, f.id).toMatch(/^[a-z0-9-]+$/);
      expect(shrineBySlug(f.place), f.id).toBeTruthy();
      expect(f.sourceUrl, f.id).toMatch(/^https:\/\//);
      expect([...f.summary].length, f.id).toBeLessThanOrEqual(40);
      expect(f.checkedAt, f.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const { start, end } = ruleDates(f.rule, 2027);
      expect(
        new Date(`${start}T00:00:00Z`).toISOString().slice(0, 10),
        f.id,
      ).toBe(start);
      expect(end >= start, f.id).toBe(true);
    }
  });

  it("gives a sorted year with every regular festival and unique ids", () => {
    const list = festivalTimeline("2028-02-01");
    expect(list.map((e) => e.start)).toEqual(list.map((e) => e.start).sort());
    expect(new Set(list.map((e) => e.id)).size).toBe(list.length);
    for (const f of FESTIVALS)
      expect(
        list.some((e) => e.id.startsWith(f.id)),
        f.id,
      ).toBe(true);
  });

  it("prefers the announced entry over the usual date", () => {
    const ebisu = festivalTimeline("2026-12-26").filter(
      (e) => e.place === "imamiya-ebisu" && e.start === "2027-01-09",
    );
    expect(ebisu).toHaveLength(1);
    expect(ebisu[0].announced).toBe(true);
  });
});

describe("limited goods on the timeline", () => {
  const goods = (today: string) =>
    fullTimeline(today).filter((e) => e.type !== "festival");

  it("shows real end dates, and never invents one", () => {
    const list = goods("2026-12-26");
    const ranged = list.find((e) => e.id === "heian-jingu-shogatsu-2027");
    expect(ranged).toMatchObject({
      typeLabel: "御朱印",
      openEnded: false,
      when: "1/1（五）–1/15（五）",
      details: "初穗料 ¥500",
    });
    const open = list.find((e) => e.id === "shiba-daijingu-kyoun-2027");
    expect(open).toMatchObject({
      openEnded: true,
      start: "2026-12-05",
      end: "2026-12-05",
      when: "12/5（六）起，送完為止",
    });
    // 日曆要佔滿整段時間，並說明結束日是暫記的
    const ics = toIcs([open!], "2026-12-26").replaceAll("\r\n ", "");
    expect(ics).toContain(
      "DTSTART;VALUE=DATE:20261205\r\nDTEND;VALUE=DATE:20270204\r\n",
    );
    expect(ics).toMatch(/SUMMARY:.*（送完為止）/);
    expect(ics).toContain("公告沒寫結束日");
    expect(new URL(googleCalendarUrl(open!)).searchParams.get("dates")).toBe(
      "20261205/20270204",
    );
    expect(new URL(googleCalendarUrl(ranged!)).searchParams.get("dates")).toBe(
      "20270101/20270116",
    );
    expect(
      goods("2027-03-15").some((e) => e.id === "shiba-daijingu-kyoun-2027"),
    ).toBe(false);
  });

  it("keeps ids unique across festivals and goods", () => {
    const ids = fullTimeline("2026-12-26").map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("calendar output", () => {
  const [event] = festivalTimeline("2027-07-20").filter(
    (e) => e.id === "tenjin-2027",
  );

  it("writes valid all-day events with an exclusive end date", () => {
    const ics = toIcs([event], "2027-07-20", "祭典, 測試");
    expect(ics).toContain(
      "DTSTART;VALUE=DATE:20270724\r\nDTEND;VALUE=DATE:20270726\r\n",
    );
    expect(ics).toContain("UID:tenjin-2027@milifix.com");
    expect(ics).toContain("X-WR-CALNAME:祭典\\, 測試");
    expect(ics.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
    for (const line of ics.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it("folds without breaking characters", () => {
    const line = `DESCRIPTION:${"祭".repeat(60)}`;
    expect(foldLine(line).replaceAll("\r\n ", "")).toBe(line);
  });

  it("builds a Google Calendar link", () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.searchParams.get("dates")).toBe("20270724/20270726");
    expect(url.searchParams.get("text")).toBe("天神祭｜大阪天滿宮");
  });
});
