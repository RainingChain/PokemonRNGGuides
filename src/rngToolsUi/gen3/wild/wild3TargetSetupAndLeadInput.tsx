import { Flex } from "~/components";
import { FormCard, FormSummary } from "~/components/form";

import Instructions_calib_skip_setup from "./instructions_calib_skip_setup.mdx";
import { TargetSetup, Wild3TargetSetupInput } from "./wild3TargetSetupInput";
import React from "react";
import { calculateTargetSetupResult } from "./calculateTargetSetupResult";
import {
  parseWild3CalibratorPrefill,
  type Wild3CalibratorPrefill,
} from "./wild3CalibratorLink";

type Props = {
  displayInstructions: boolean;
  permitEnablingDebugOptions: boolean;
  prefill?: Wild3CalibratorPrefill | null;
};

export const Wild3TargetSetupAndLeadInput = ({
  displayInstructions,
  permitEnablingDebugOptions,
  prefill,
}: Props) => {
  const [targetSetup, setTargetSetup] = React.useState<TargetSetup | null>(
    null,
  );

  const [targetSetupResult, setTargetSetupResult] =
    React.useState<React.ReactNode>(null);

  React.useEffect(() => {
    if (targetSetup == null) {
      return setTargetSetupResult(null);
    }

    calculateTargetSetupResult({
      targetSetup,
      leadCycleSpeed: targetSetup.cycleOptions.useAdvancedCycleOptions
        ? targetSetup.cycleOptions.leadCycleSpeed
        : null,
      audioInfluences: targetSetup.cycleOptions.audioInfluences,
      feebasCycles: targetSetup.feebasCycle,
      useCommonRange: !targetSetup.cycleOptions.useAdvancedCycleOptions,
      useMgbaCycleTiming: targetSetup.cycleOptions.useMgbaCycleTiming,
    }).then(({ content }) => {
      setTargetSetupResult(content);
    });
  }, [targetSetup]);

  return (
    <Flex vertical gap={10}>
      {displayInstructions && <Instructions_calib_skip_setup />}
      <Wild3TargetSetupInput
        setTargetSetup={(setup) => {
          if (setup != null || !permitEnablingDebugOptions) {
            setTargetSetup(setup);
          }
        }}
        prefill={prefill}
        alwaysShowAdvancedCycleOptions
        permitEnablingDebugOptions={permitEnablingDebugOptions}
      />
      {targetSetupResult != null && targetSetup != null && (
        <Flex vertical gap={20} mt={20}>
          <FormCard>
            <FormSummary
              rows={[{ label: "Target Pokémon", value: targetSetupResult }]}
            />
          </FormCard>
        </Flex>
      )}
    </Flex>
  );
};

export const Wild3TargetSetupAndLeadInputStandalone = ({
  permitEnablingDebugOptions,
}: {
  permitEnablingDebugOptions: boolean;
}) => {
  const [prefill] = React.useState(() =>
    parseWild3CalibratorPrefill(
      typeof window === "undefined" ? "" : window.location.search,
    ),
  );

  return (
    <Wild3TargetSetupAndLeadInput
      displayInstructions={false}
      permitEnablingDebugOptions={permitEnablingDebugOptions}
      prefill={prefill}
    />
  );
};
