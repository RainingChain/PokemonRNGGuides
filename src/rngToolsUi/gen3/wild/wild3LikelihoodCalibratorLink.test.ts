import { expect, test } from "bun:test";
import type { TargetSetup } from "./wild3TargetSetupInput";
import { defaultWild3CycleOptions } from "./wild3CycleOptions";
import {
  createWild3LikelihoodCalibratorHref,
  parseWild3LikelihoodCalibratorPrefill,
} from "./wild3LikelihoodCalibratorLink";

const targetSetup: TargetSetup = {
  map: "MAP_ROUTE101",
  action: "SweetScentLand",
  feebasState: "NotInMap",
  feebasVblankCount: null,
  feebasCycle: null,
  roamerState: "Inactive",
  massOutbreakState: "Inactive",
  lead: { Synchronize: "Adamant" },
  targetPaintingAdvs: { before: 0, after: 1234 },
  targetMethod: "Wild2",
  requiresWhiteFlute: false,
  safariPokeblock: null,
  aceSid: 5678,
  cycleOptions: {
    ...defaultWild3CycleOptions,
    audioInfluences: { weather: "Rain", playing_song: "BikeSong" },
    leadCycleSpeed: 603,
  },
};

test("calibrator link preserves selected setup without ACE SID", () => {
  const href = createWild3LikelihoodCalibratorHref(targetSetup);
  const search = new URL(href, "https://pokemonrng.com").search;

  expect(parseWild3LikelihoodCalibratorPrefill(search)).toEqual({
    map: "MAP_ROUTE101",
    action: "SweetScentLand",
    feebasState: "NotInMap",
    feebasVblankCount: null,
    roamerState: "Inactive",
    massOutbreakState: "Inactive",
    lead: { Synchronize: "Adamant" },
    targetPaintingAdvs: { before: 0, after: 1234 },
    targetMethod: "Wild2",
    requiresWhiteFlute: false,
    safariPokeblock: null,
    feebasCycles: null,
    audioInfluences: { weather: "Rain", playing_song: "BikeSong" },
    leadCycleSpeed: 603,
  });
});

test("calibrator link preserves the selected Feebas cycle", () => {
  const feebasSetup: TargetSetup = {
    ...targetSetup,
    map: "MAP_ROUTE119",
    feebasState: "OnFeebasTile",
    feebasCycle: 651714,
  };
  const href = createWild3LikelihoodCalibratorHref(feebasSetup);
  const search = new URL(href, "https://pokemonrng.com").search;

  expect(parseWild3LikelihoodCalibratorPrefill(search)).toEqual({
    map: "MAP_ROUTE119",
    action: "SweetScentLand",
    feebasState: "OnFeebasTile",
    feebasVblankCount: null,
    roamerState: "Inactive",
    massOutbreakState: "Inactive",
    lead: { Synchronize: "Adamant" },
    targetPaintingAdvs: { before: 0, after: 1234 },
    targetMethod: "Wild2",
    requiresWhiteFlute: false,
    safariPokeblock: null,
    feebasCycles: 651714,
    audioInfluences: { weather: "Rain", playing_song: "BikeSong" },
    leadCycleSpeed: 603,
  });
});

test("invalid or incomplete setup links use the blank form", () => {
  const validHref = createWild3LikelihoodCalibratorHref(targetSetup);
  const validSearch = new URL(validHref, "https://pokemonrng.com").search;
  const incompleteSetup = { map: "MAP_ROUTE101" };

  expect(
    [
      "",
      "?setup=%7B",
      `?setup=${encodeURIComponent(JSON.stringify(incompleteSetup))}`,
      validSearch.replace("MAP_ROUTE101", "MAP_UNKNOWN"),
    ].map(parseWild3LikelihoodCalibratorPrefill),
  ).toEqual([null, null, null, null]);
});
