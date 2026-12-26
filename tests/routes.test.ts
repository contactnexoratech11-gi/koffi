import { expect, test } from "vitest";
import { localizedRewrites } from "../src/i18n/routes";

test("les adresses traduites ont une règle exacte et une règle pour les sous-pages", () => {
  const rules = localizedRewrites();
  expect(rules).toContainEqual({ source: "/fr/discographie", destination: "/fr/discography" });
  expect(rules).toContainEqual({ source: "/fr/discographie/:path+", destination: "/fr/discography/:path+" });
  expect(rules.some((r) => r.source.endsWith(":path*"))).toBe(false);
});
