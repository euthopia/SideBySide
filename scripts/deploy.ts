import { environmentFromArgument } from "../environments.ts";
import { RELEASE } from "../release.ts";
import { deployBuild, deploymentsOf, serve } from "./cloudflare.ts";
import { passesSmoke } from "./smoke.ts";

/** Ships the finished build to one environment, and puts the last release back if it misbehaves. */
const environment = environmentFromArgument(process.argv[2]);
const [previous] = deploymentsOf(environment.worker);

deployBuild(environment.name);

if (await passesSmoke(environment, RELEASE.commit)) {
  console.log(`${RELEASE.version} is live on https://${environment.domain}`);
} else {
  process.exitCode = 1;
  if (previous) {
    serve(environment.worker, previous);
    console.error(`${RELEASE.version} failed its checks. The previous release is serving again.`);
  } else {
    console.error(`${RELEASE.version} failed its checks, and there is no earlier release.`);
  }
}
