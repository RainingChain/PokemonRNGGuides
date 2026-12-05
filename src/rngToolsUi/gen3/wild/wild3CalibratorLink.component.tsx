import { Button } from "~/components";
import { createWild3CalibratorHref } from "./wild3CalibratorLink";
import type { TargetSetup } from "./wild3TargetSetupInput";

export const Wild3CalibratorLink = ({
  targetSetup,
}: {
  targetSetup: TargetSetup;
}) => (
  <Button
    trackerId="wild3_open_likelihood_calibrator"
    href={createWild3CalibratorHref(targetSetup)}
    target="_blank"
    rel="noopener noreferrer"
  >
    Open Likelihood Calibrator
  </Button>
);
