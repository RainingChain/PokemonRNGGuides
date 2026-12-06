import { z } from "zod";
import { isEqual } from "lodash-es";
import { pokeblockSchema } from "~/types/pokeblock";
import {
  gen3LeadSchema,
  gen3Leads,
  wild3Actions,
  wild3FeebasStates,
  wild3MassOutbreakStates,
  wild3RoamerStates,
} from "./utils";
import { wild3AudioInfluencesSchema } from "./wild3AudioInfluences";
import type { TargetSetup } from "./wild3TargetSetupInput";
import { getWild3EmeraldGameData } from "./data/wild3GameData";

const likelihoodCalibratorPrefillSchema = z
  .object({
    map: z
      .string()
      .refine((map) => getWild3EmeraldGameData().maps.includes(map)),
    action: z.enum(wild3Actions),
    feebasState: z.enum(wild3FeebasStates),
    feebasVblankCount: z.number().int().min(0).max(5).nullable(),
    roamerState: z.enum(wild3RoamerStates),
    massOutbreakState: z.enum(wild3MassOutbreakStates),
    lead: gen3LeadSchema.refine((lead) =>
      gen3Leads.some((item) => isEqual(item, lead)),
    ),
    targetPaintingAdvs: z.object({
      before: z.number().int().min(0).max(0xffffffff),
      after: z.number().int().min(0).max(0xffffffff),
    }),
    targetMethod: z.enum(["Wild1", "Wild2", "Wild4"]),
    requiresWhiteFlute: z.boolean(),
    safariPokeblock: pokeblockSchema,
    feebasCycles: z.number().int().min(0).max(0xffffffff).nullable(),
    audioInfluences: wild3AudioInfluencesSchema,
    leadCycleSpeed: z.number().int().min(0).max(900).optional(),
  })
  .refine(
    ({ feebasState, feebasCycles }) =>
      feebasState !== "OnFeebasTile" || feebasCycles != null,
  );

export type Wild3LikelihoodCalibratorPrefill = z.infer<
  typeof likelihoodCalibratorPrefillSchema
>;

export const createWild3LikelihoodCalibratorHref = (
  targetSetup: TargetSetup,
): string => {
  const href = "/emerald-wild-method-likelihood-calculator/";
  const prefill = likelihoodCalibratorPrefillSchema.safeParse({
    ...targetSetup,
    feebasCycles: targetSetup.feebasCycle,
    audioInfluences: targetSetup.cycleOptions.audioInfluences,
    leadCycleSpeed: targetSetup.cycleOptions.leadCycleSpeed,
  });

  if (!prefill.success) {
    return href;
  }

  const params = new URLSearchParams({ setup: JSON.stringify(prefill.data) });

  return `${href}?${params}`;
};

export const parseWild3LikelihoodCalibratorPrefill = (
  search: string,
): Wild3LikelihoodCalibratorPrefill | null => {
  const encoded = new URLSearchParams(search).get("setup");
  if (encoded == null) {
    return null;
  }

  try {
    const result = likelihoodCalibratorPrefillSchema.safeParse(
      JSON.parse(encoded),
    );

    return result.success ? result.data : null;
  } catch {
    return null;
  }
};
