import { defineRailway, github, postgres, project, service } from "railway/iac";

import type { VariableValue } from "railway/iac";

const repo = "wu-wilson/typurr";
const googleClientId = "330279561073-0efca9uqc3vu385qd1an595gmddf9aj0.apps.googleusercontent.com";

export default defineRailway(() => {
  const db = postgres("Postgres", {
    region: "sfo",
    volume: { allowOnlineResize: true, region: "sfo", sizeMB: 50000 },
  });
  db.deploy = { multiRegionConfig: { sfo: { numReplicas: 1 } } };
  db.networking = { privateNetworkEndpoint: "postgres", tcpProxies: { "5432": null } };

  const web = (name: string, domain: string, env: Record<string, string | VariableValue>) =>
    service(name, {
      source: github(repo, { branch: "master", checkSuites: false, rootDirectory: `/${name}` }),
      build: {
        builder: "RAILPACK",
        buildEnvironment: "V3",
        buildCommand: "npm run build",
        watchPatterns: [`${name}/**`],
      },
      deploy: {
        startCommand: "npm start",
        healthcheckPath: "/",
        healthcheckTimeout: 100,
        restartPolicyType: "ON_FAILURE",
        restartPolicyMaxRetries: 10,
      },
      replicas: { sfo: 1 },
      domains: [domain],
      env,
    });

  const cron = (name: string, cronSchedule: string, env: Record<string, string | VariableValue>) =>
    service(name, {
      source: github(repo, { branch: "master", checkSuites: false, rootDirectory: `/${name}` }),
      build: {
        builder: "RAILPACK",
        buildEnvironment: "V3",
        buildCommand: "npm run build",
        watchPatterns: [`${name}/**`],
      },
      deploy: { startCommand: "npm start", cronSchedule, restartPolicyType: "NEVER" },
      replicas: { sfo: 1 },
      env,
    });

  return project("typurr", {
    resources: [
      db,
      web("server", "api.typurr.dev", {
        DATABASE_URL: db.env.DATABASE_URL,
        ALLOWED_ORIGINS: "https://typurr.dev",
        GOOGLE_CLIENT_ID: googleClientId,
      }),
      web("client", "typurr.dev", {
        VITE_API_URL: "https://api.typurr.dev",
        VITE_GOOGLE_CLIENT_ID: googleClientId,
      }),
      cron("cron-cleanup", "0 9 * * *", { DATABASE_URL: db.env.DATABASE_URL }),
    ],
    variables: { ignore: ["Postgres/*"] },
  });
});
