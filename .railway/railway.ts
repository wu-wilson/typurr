import { defineRailway, github, postgres, preserve, project, service } from "railway/iac";

import type { ServiceConfigInput, VariableValue } from "railway/iac";

const repo = "wu-wilson/typurr";
const googleClientId = "330279561073-0efca9uqc3vu385qd1an595gmddf9aj0.apps.googleusercontent.com";

export default defineRailway(() => {
  const db = postgres("Postgres", {
    region: "sfo",
    volume: { allowOnlineResize: true, region: "sfo", sizeMB: 50000 },
  });
  db.deploy = { multiRegionConfig: { sfo: { numReplicas: 1 } } };
  db.networking = { privateNetworkEndpoint: "postgres", tcpProxies: { "5432": null } };

  // Each service is the folder of the repo it's named for.
  const app = (name: string, { deploy, ...config }: ServiceConfigInput) =>
    service(name, {
      source: github(repo, { branch: "master", checkSuites: false, rootDirectory: `/${name}` }),
      build: {
        builder: "RAILPACK",
        buildEnvironment: "V3",
        buildCommand: "npm run build",
        watchPatterns: [`${name}/**`],
      },
      deploy: { startCommand: "npm start", ...deploy },
      replicas: { sfo: 1 },
      ...config,
    });

  const web = (name: string, domain: string, env: Record<string, string | VariableValue>) =>
    app(name, {
      deploy: {
        healthcheckPath: "/",
        healthcheckTimeout: 100,
        restartPolicyType: "ON_FAILURE",
        restartPolicyMaxRetries: 10,
        // Time for open requests to finish on SIGTERM. The app gives up on one after 20 seconds.
        drainingSeconds: 20,
      },
      domains: [domain],
      env,
    });

  return project("typurr", {
    resources: [
      db,
      web("server", "api.typurr.dev", {
        DATABASE_URL: db.env.DATABASE_URL,
        API_URL: "https://api.typurr.dev",
        ALLOWED_ORIGINS: "https://typurr.dev",
        GOOGLE_CLIENT_ID: googleClientId,
        // Set in the server's Variables tab, never in this file.
        GOOGLE_CLIENT_SECRET: preserve(),
      }),
      web("client", "typurr.dev", {
        VITE_API_URL: "https://api.typurr.dev",
      }),
      app("cron", {
        deploy: { cronSchedule: "0 9 * * *", restartPolicyType: "NEVER" },
        env: { DATABASE_URL: db.env.DATABASE_URL },
      }),
    ],
  });
});
