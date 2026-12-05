import {
  Gen3Method,
  Wild3Action,
  Wild3FeebasState,
  Wild3RoamerState,
  Wild3MassOutbreakState,
  Gen3Lead,
} from "~/rngTools";
import {
  FormSection,
  FormSelectField,
  FormSwitchField,
  PokeblockField,
  SelectField,
  SwitchGroup,
  ToolForm,
  type ToolFormSubmit,
} from "~/components/form";
import { toOptions } from "~/utils/options";
import { useFormContext, useWatch_UNSAFE } from "~/hooks/form";
import { z } from "zod";
import React from "react";

import {
  formatMapName,
  formatActionName,
  wild3Actions,
  wild3FeebasStates,
  formatRoamerStateName,
  wild3RoamerStates,
  wild3MassOutbreakStates,
  formatMassOutbreakStateName,
  formatFeebasStateName,
  leadsLabels,
  gen3Leads,
} from "./utils";
import { getWild3EmeraldGameData } from "./data/wild3GameData";
import { getPossibleValuesForMap } from "./dataUtils";
import { calculateTargetSetupResult } from "./calculateTargetSetupResult";
import { Pokeblock, pokeblockSchema } from "~/types/pokeblock";
import { PaintingReseedingFields } from "../pokemonRng/targetSetupInput";
import { lcrng_distance } from "~/utils/lcrng";
import { FeebasTilesField } from "./feebasMap";
import {
  FeebasVblankCountField,
  getMostProbableFeebasVblankCount,
} from "./wild3FeebasVblankCountSelector";
import {
  formatPlayingSong,
  formatWild3Weather,
  getDefaultWild3AudioInfluences,
  getWild3AudioInfluenceOptions,
  normalizeWild3AudioInfluences,
} from "./wild3AudioInfluences";
import {
  createWild3CalibratorHref,
  type Wild3CalibratorPrefill,
} from "./wild3CalibratorLink";
import { isEqual } from "lodash-es";
import {
  defaultWild3CycleOptions,
  type Wild3CycleOptions,
} from "./wild3CycleOptions";
import { Wild3LeadCycleSpeedInput } from "./wild3LeadCycleSpeedInput";
import { leadCycleSpeedTooltip } from "./wild3Labels";
import { Button } from "~/components";

const emeraldWildGameData = getWild3EmeraldGameData();

// Wild5 is not supported. To support it, we would need to be able to indicate the number of PID rerolls when the vblank occured.
// Wild3 is currently bugged.
const supportedGen3Methods = ["Wild1", "Wild2", "Wild4"] as Gen3Method[];

export const wild3TargetSetupSchema = z
  .object({
    map: z.string(),
    feebasState: z.enum(wild3FeebasStates),
    roamerState: z.enum(wild3RoamerStates),
    massOutbreakState: z.enum(wild3MassOutbreakStates),
    action: z.enum(wild3Actions),
    // Limitation: value in Select must be a primitive, so we use the index instead of Gen3Lead.
    leadIdx: z
      .number()
      .min(0)
      .max(gen3Leads.length - 1),
    usingPaintingReseeding: z.boolean(),
    targetFrameBeforePainting: z.number().min(1).max(0xffff),
    targetMethod: z.enum(supportedGen3Methods),
    targetAdvance: z.number().int().min(0).max(0xffffffff),
    requiresWhiteFlute: z.boolean(),
    safariPokeblock: pokeblockSchema,
    feebasCycles: z.array(z.number().int().min(0).max(0xffffffff)),
    feebasVblankCount: z.number().int().min(0).max(5).nullable(),
    useAutomaticFeebasVblankCount: z.boolean(),
    useAdvancedCycleOptions: z.boolean(),
    weather: z.enum(["Sunny", "Rain", "Thunderstorm"]),
    playingSong: z.enum(["MapSong", "BikeSong", "SurfSong"]),
    leadCycleSpeed: z.number().int().min(0).max(900),
    cycleTiming: z.enum(["Retail", "mGBA"]),
  })
  .refine(
    ({ feebasState, feebasCycles }) =>
      feebasState !== "OnFeebasTile" || feebasCycles.length > 0,
    {
      message: "A feebas fishing spot must be defined.",
      path: ["feebasCycles"],
    },
  );

export type TargetSetup = {
  map: string;
  action: Wild3Action;
  feebasState: Wild3FeebasState;
  feebasVblankCount: number | null;
  feebasCycle: number | null;
  roamerState: Wild3RoamerState;
  massOutbreakState: Wild3MassOutbreakState;
  lead: Gen3Lead;
  targetPaintingAdvs: { before: number; after: number };
  targetMethod: Gen3Method;
  requiresWhiteFlute: boolean;
  safariPokeblock: Pokeblock | null;
  aceSid: number | null;
  cycleOptions: Wild3CycleOptions;
};

export type FormState = z.infer<typeof wild3TargetSetupSchema>;

const getInitialValues = (): FormState => {
  return {
    map: "MAP_ROUTE101",
    action: "SweetScentLand",
    feebasState: "NotInMap",
    roamerState: "Inactive",
    massOutbreakState: "Inactive",
    leadIdx: 0,
    usingPaintingReseeding: false,
    targetFrameBeforePainting: 1,
    targetAdvance: 1000,
    targetMethod: "Wild1",
    requiresWhiteFlute: false,
    safariPokeblock: null,
    feebasCycles: [],
    feebasVblankCount: 0,
    useAutomaticFeebasVblankCount: true,
    useAdvancedCycleOptions: false,
    weather: "Sunny",
    playingSong: "MapSong",
    leadCycleSpeed: defaultWild3CycleOptions.leadCycleSpeed,
    cycleTiming: "Retail",
  };
};

const getSetupFormValues = (
  prefill: Omit<TargetSetup, "aceSid" | "cycleOptions" | "feebasCycle">,
  feebasCycle: number | null,
  cycleOptions: Wild3CycleOptions,
): FormState => {
  return {
    ...getInitialValues(),
    map: prefill.map,
    action: prefill.action,
    feebasState: prefill.feebasState,
    feebasVblankCount: prefill.feebasVblankCount,
    roamerState: prefill.roamerState,
    massOutbreakState: prefill.massOutbreakState,
    leadIdx: gen3Leads.findIndex((lead) => isEqual(lead, prefill.lead)),
    usingPaintingReseeding: prefill.targetPaintingAdvs.before !== 0,
    targetFrameBeforePainting: prefill.targetPaintingAdvs.before,
    targetAdvance: prefill.targetPaintingAdvs.after,
    targetMethod: prefill.targetMethod,
    requiresWhiteFlute: prefill.requiresWhiteFlute,
    safariPokeblock: prefill.safariPokeblock,
    feebasCycles: feebasCycle == null ? [] : [feebasCycle],
    useAutomaticFeebasVblankCount:
      prefill.feebasState !== "OnFeebasTile" ||
      prefill.feebasVblankCount == null,
    useAdvancedCycleOptions: cycleOptions.useAdvancedCycleOptions,
    weather: cycleOptions.audioInfluences.weather,
    playingSong: cycleOptions.audioInfluences.playing_song,
    leadCycleSpeed: cycleOptions.leadCycleSpeed,
    cycleTiming: cycleOptions.useMgbaCycleTiming ? "mGBA" : "Retail",
  };
};

export const getInitialValuesWithPrefill = (
  prefill: Wild3CalibratorPrefill | null,
): FormState => {
  if (prefill == null) {
    return { ...getInitialValues(), useAdvancedCycleOptions: true };
  }

  return getSetupFormValues(prefill, prefill.feebasCycles, {
    ...defaultWild3CycleOptions,
    useAdvancedCycleOptions: true,
    audioInfluences: prefill.audioInfluences,
    leadCycleSpeed:
      prefill.leadCycleSpeed ?? defaultWild3CycleOptions.leadCycleSpeed,
  });
};

const convertFormStateValuesToTargetSetup = (
  values: FormState,
): TargetSetup => {
  const lead = gen3Leads[values.leadIdx];
  const audioInfluences = values.useAdvancedCycleOptions
    ? normalizeWild3AudioInfluences(values.map, values.action, {
        weather: values.weather,
        playing_song: values.playingSong,
      })
    : getDefaultWild3AudioInfluences(values.map, values.action);
  const feebasCycle = values.feebasCycles[0] ?? null;
  const feebasVblankCount =
    values.feebasState !== "OnFeebasTile"
      ? null
      : values.useAutomaticFeebasVblankCount && feebasCycle != null
        ? getMostProbableFeebasVblankCount(feebasCycle, audioInfluences.weather)
        : values.feebasVblankCount;

  return {
    map: values.map,
    action: values.action,
    feebasState: values.feebasState,
    roamerState: values.roamerState,
    massOutbreakState: values.massOutbreakState,
    lead,
    targetPaintingAdvs: {
      before: values.usingPaintingReseeding
        ? values.targetFrameBeforePainting
        : 0,
      after: values.targetAdvance,
    },
    feebasVblankCount,
    feebasCycle: values.feebasState === "OnFeebasTile" ? feebasCycle : null,
    targetMethod: values.targetMethod,
    requiresWhiteFlute:
      values.action === "RockSmash" && values.requiresWhiteFlute,
    safariPokeblock: values.safariPokeblock,
    aceSid: null,
    cycleOptions: {
      useAdvancedCycleOptions: values.useAdvancedCycleOptions,
      audioInfluences,
      leadCycleSpeed:
        lead === "Egg"
          ? 0
          : values.useAdvancedCycleOptions
            ? values.leadCycleSpeed
            : defaultWild3CycleOptions.leadCycleSpeed,
      useMgbaCycleTiming:
        values.useAdvancedCycleOptions && values.cycleTiming === "mGBA",
    },
  };
};

type FieldsProps = {
  mapId: string;
  action: Wild3Action;
  feebasState: Wild3FeebasState;
  feebasCycles: number[];
  usingPaintingReseeding: boolean;
  equivalentInitialAdvs: number;
  alwaysShowAdvancedCycleOptions: boolean;
};

const Fields = ({
  mapId,
  action,
  feebasState,
  feebasCycles,
  usingPaintingReseeding,
  equivalentInitialAdvs,
  alwaysShowAdvancedCycleOptions,
}: FieldsProps) => {
  const {
    actions,
    feebas_states,
    roamer_states,
    mass_outbreak_states,
    canUsePokeblock,
  } = getPossibleValuesForMap(mapId, action);
  const mapField = (
    <FormSelectField<FormState>
      name="map"
      label="Map"
      options={toOptions(emeraldWildGameData.maps, formatMapName)}
    />
  );

  if (actions.length === 0) {
    return <FormSection>{mapField}</FormSection>;
  }

  const cycleOptionsFields = (
    <CycleCalibrationFields
      showCalibratorLink={!alwaysShowAdvancedCycleOptions}
    />
  );

  return (
    <FormSection>
      {mapField}
      <FormSelectField<FormState>
        name="action"
        label="Player action"
        options={toOptions(actions, formatActionName)}
      />
      {(action === "RockSmash" || canUsePokeblock) && (
        <SwitchGroup>
          {action === "RockSmash" && (
            <FormSwitchField<FormState>
              name="requiresWhiteFlute"
              label="Using White Flute?"
            />
          )}
          {canUsePokeblock && (
            <PokeblockField<FormState>
              name="safariPokeblock"
              label="Using Pokéblock?"
            />
          )}
        </SwitchGroup>
      )}
      <FormSelectField<FormState>
        name="leadIdx"
        label="Lead"
        // Limitation: value must be a primitive, so we use the index instead of Gen3Lead.
        options={leadsLabels}
      />
      <PaintingReseedingFields
        usingPaintingReseeding={usingPaintingReseeding}
        equivalentInitialAdvs={equivalentInitialAdvs}
      />
      <FormSelectField<FormState>
        name="targetMethod"
        label="Target method"
        options={toOptions(supportedGen3Methods)}
      />
      {alwaysShowAdvancedCycleOptions ? (
        cycleOptionsFields
      ) : (
        <FormSwitchField<FormState>
          name="useAdvancedCycleOptions"
          label="Display advanced cycle calibration options"
        >
          {cycleOptionsFields}
        </FormSwitchField>
      )}
      {feebas_states.length > 1 && (
        <>
          <FormSelectField<FormState>
            name="feebasState"
            label="Feebas state"
            options={toOptions(feebas_states, formatFeebasStateName)}
          />
          <FeebasTilesField<FormState>
            name="feebasCycles"
            label="Feebas fishing spot"
            canOnlySelectOne
          />
          {feebasState === "OnFeebasTile" && (
            <FeebasVblankCountField feebasCycle={feebasCycles[0] ?? null} />
          )}
        </>
      )}
      {roamer_states.length > 1 && (
        <FormSelectField<FormState>
          name="roamerState"
          label="Roamer state"
          options={toOptions(roamer_states, formatRoamerStateName)}
        />
      )}
      {mass_outbreak_states.length > 1 && (
        <FormSelectField<FormState>
          name="massOutbreakState"
          label="Mass outbreak state"
          options={toOptions(mass_outbreak_states, formatMassOutbreakStateName)}
        />
      )}
    </FormSection>
  );
};

export const useWild3TargetSetup = (): TargetSetup | null => {
  const values = useWatch_UNSAFE<FormState>();
  const parsedValues = wild3TargetSetupSchema.safeParse(values);

  return parsedValues.success
    ? convertFormStateValuesToTargetSetup(parsedValues.data)
    : null;
};

const CycleCalibrationFields = ({
  showCalibratorLink,
}: {
  showCalibratorLink: boolean;
}) => {
  const { setFieldValue } = useFormContext<FormState>();
  const targetSetup = useWild3TargetSetup();

  if (targetSetup == null) {
    return null;
  }

  const { audioInfluences, leadCycleSpeed } = targetSetup.cycleOptions;
  const { weathers, playingSongs } = getWild3AudioInfluenceOptions(
    targetSetup.map,
    targetSetup.action,
  );

  return (
    <>
      <FormSection>
        {weathers.length > 1 && (
          <SelectField
            label="Weather audio"
            value={audioInfluences.weather}
            options={toOptions(weathers, formatWild3Weather)}
            onChange={(weather) => setFieldValue("weather", weather)}
          />
        )}
        {playingSongs.length > 1 && (
          <SelectField
            label="Playing song"
            value={audioInfluences.playing_song}
            options={toOptions(playingSongs, formatPlayingSong)}
            onChange={(song) => setFieldValue("playingSong", song)}
          />
        )}
        <FormSelectField<FormState>
          name="cycleTiming"
          label="Cycle timing"
          options={[
            { label: "Retail", value: "Retail" },
            { label: "mGBA", value: "mGBA" },
          ]}
        />
      </FormSection>
      {targetSetup.lead !== "Egg" && (
        <FormSection>
          <Wild3LeadCycleSpeedInput
            label="Lead Cycle Speed"
            {...leadCycleSpeedTooltip()}
            idealLeadCycleSpeed={null}
            leadCycleSpeed={leadCycleSpeed}
            setLeadCycleSpeed={(speed) => {
              if (speed !== leadCycleSpeed) {
                setFieldValue("leadCycleSpeed", speed);
              }
            }}
          />
        </FormSection>
      )}

      {showCalibratorLink && <Wild3CalibSetupLink />}
    </>
  );
};

export const Wild3TargetSetupInputFields = ({
  alwaysShowAdvancedCycleOptions = false,
}: {
  alwaysShowAdvancedCycleOptions?: boolean;
}) => {
  const map = useWatch_UNSAFE<FormState, "map">({ name: "map" });
  const action = useWatch_UNSAFE<FormState, "action">({ name: "action" });
  const feebasState = useWatch_UNSAFE<FormState, "feebasState">({
    name: "feebasState",
  });
  const feebasCycles = useWatch_UNSAFE<FormState, "feebasCycles">({
    name: "feebasCycles",
  });
  const usingPaintingReseeding = useWatch_UNSAFE<
    FormState,
    "usingPaintingReseeding"
  >({
    name: "usingPaintingReseeding",
  });
  const targetFrameBeforePainting = useWatch_UNSAFE<
    FormState,
    "targetFrameBeforePainting"
  >({
    name: "targetFrameBeforePainting",
  });
  const targetAdvance = useWatch_UNSAFE<FormState, "targetAdvance">({
    name: "targetAdvance",
  });
  const equivalentInitialAdvs =
    (lcrng_distance(0, targetFrameBeforePainting) + targetAdvance) % 2 ** 32;

  return (
    <Fields
      mapId={map}
      action={action}
      feebasState={feebasState}
      feebasCycles={feebasCycles}
      usingPaintingReseeding={usingPaintingReseeding}
      equivalentInitialAdvs={equivalentInitialAdvs}
      alwaysShowAdvancedCycleOptions={alwaysShowAdvancedCycleOptions}
    />
  );
};

const Wild3CalibSetupLink = () => {
  const targetSetup = useWild3TargetSetup();

  return targetSetup == null ? null : (
    <Button
      trackerId="wild3_open_likelihood_calibrator"
      href={createWild3CalibratorHref(targetSetup)}
      target="_blank"
      rel="noopener noreferrer"
    >
      Open Likelihood Calibrator
    </Button>
  );
};

const Wild3CalibSetupFields = ({
  onSetupChange,
}: {
  onSetupChange: () => void;
}) => {
  const values = useWatch_UNSAFE<FormState>();
  const previousValues = React.useRef(values);

  React.useEffect(() => {
    if (isEqual(previousValues.current, values)) {
      return;
    }

    previousValues.current = values;
    onSetupChange();
  }, [values, onSetupChange]);

  return <Wild3TargetSetupInputFields />;
};

export const Wild3CalibSetupInput = ({
  setTargetSetup,
  setupPrefill,
}: {
  setTargetSetup: (targetSetup: TargetSetup | null) => void;
  setupPrefill?: TargetSetup | null;
}) => {
  const onSubmit: ToolFormSubmit<FormState> = async (values) => {
    const targetSetup = convertFormStateValuesToTargetSetup(values);
    const { content } = await calculateTargetSetupResult({
      targetSetup,
      leadCycleSpeed: targetSetup.cycleOptions.useAdvancedCycleOptions
        ? targetSetup.cycleOptions.leadCycleSpeed
        : null,
      audioInfluences: targetSetup.cycleOptions.audioInfluences,
      feebasCycles: targetSetup.feebasCycle,
      showProbabilityInfo: false,
      useCommonRange: !targetSetup.cycleOptions.useAdvancedCycleOptions,
      useMgbaCycleTiming: targetSetup.cycleOptions.useMgbaCycleTiming,
    });
    setTargetSetup(content == null ? null : targetSetup);
  };

  return (
    <ToolForm<FormState, never>
      validationSchema={wild3TargetSetupSchema}
      initialValues={
        setupPrefill == null
          ? getInitialValues()
          : getSetupFormValues(
              setupPrefill,
              setupPrefill.feebasCycle,
              setupPrefill.cycleOptions,
            )
      }
      onSubmit={onSubmit}
      submitTrackerId="wild3_calib_target"
      submitButtonLabel="Calculate Target"
    >
      <Wild3CalibSetupFields onSetupChange={() => setTargetSetup(null)} />
    </ToolForm>
  );
};
