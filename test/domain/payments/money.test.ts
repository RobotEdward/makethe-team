import { describe, expect, it } from "vitest";
import { balanceWords, formatPence, parsePence, penceField } from "../../../src/domain/payments/money.js";

describe("parsePence", () => {
  it.each([
    ["5", 500], ["£5", 500], ["5.5", 550], ["4.35", 435], ["0", 0], [" 1,200.00 ", 120000], ["10000", 1_000_000],
  ])("reads %s", (input, pence) => expect(parsePence(input)).toBe(pence));

  it.each(["", "five", "5.555", "-5", "1e3", "10000.01", ".5", undefined, 5])("refuses %s", (input) =>
    expect(parsePence(input)).toBeNull());

  it("reads a minus only where credit is allowed", () => {
    expect(parsePence("-10", { allowNegative: true })).toBe(-1000);
    expect(parsePence("−£10", { allowNegative: true })).toBe(-1000);
    expect(Object.is(parsePence("-0", { allowNegative: true }), 0)).toBe(true);
  });
});

it("writes amounts and balances", () => {
  expect(formatPence(500)).toBe("£5");
  expect(formatPence(-505)).toBe("£5.05");
  expect(formatPence(123456)).toBe("£1,234.56");
  expect(penceField(-1050)).toBe("-10.50");
  expect([balanceWords(-3500), balanceWords(0), balanceWords(250)]).toEqual(["Owes £35", "All square", "£2.50 in credit"]);
});
