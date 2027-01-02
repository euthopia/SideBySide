/** The three places the app runs, in the order a change passes through them. */
export const ENVIRONMENTS = {
  sit: {
    worker: "sidebyside-sit",
    domain: "sidebyside-sit.cognitivexr.app",
    branch: "main",
    rateLimitNamespaces: { create: "7321", invite: "7322", event: "7323", party: "7324" },
  },
  uat: {
    worker: "sidebyside-uat",
    domain: "sidebyside-uat.cognitivexr.app",
    branch: "uat",
    rateLimitNamespaces: { create: "7311", invite: "7312", event: "7313", party: "7314" },
  },
  production: {
    worker: "sidebyside",
    domain: "sidebyside.cognitivexr.app",
    branch: "production",
    rateLimitNamespaces: { create: "7301", invite: "7302", event: "7303", party: "7304" },
  },
} as const;

export type EnvironmentName = keyof typeof ENVIRONMENTS;
export type Environment = (typeof ENVIRONMENTS)[EnvironmentName];

export const isEnvironmentName = (name: string | undefined): name is EnvironmentName =>
  name !== undefined && Object.hasOwn(ENVIRONMENTS, name);

/** For scripts, which must never guess where they are about to deploy. */
export function environmentFromArgument(name: string | undefined): Environment & {
  readonly name: EnvironmentName;
} {
  if (!isEnvironmentName(name)) {
    throw new Error(`Name an environment: ${Object.keys(ENVIRONMENTS).join(", ")}`);
  }
  return { name, ...ENVIRONMENTS[name] };
}
