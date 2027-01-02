import { promptText } from "@shared/booth/prompts.ts";
import { dayOn } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";

/** On its own, because every pose there is comes along with it. */
export default function PoseOfToday() {
  return <>{promptText(poseOf(dayOn(new Date())))}</>;
}
