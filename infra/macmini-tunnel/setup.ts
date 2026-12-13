/**
 * The Mac mini's shared Cloudflare Tunnel (`macmini`, remotely managed): one tunnel for every service this machine
 * serves; each service adds its hostname here. Run from the repo root:
 *   bun infra/macmini-tunnel/setup.ts --route api.commentvia.com=http://127.0.0.1:41412 [--backup <dir>] [--check]
 * It (1) creates the tunnel when missing and stores its run token in the login Keychain (`cloudflared-tunnel-macmini-
 * token`, read by run-tunnel.sh; never printed), (2) upserts each route into the tunnel's ingress (other routes are
 * kept, `http_status:404` stays last), (3) points each hostname at `<tunnel id>.cfargotunnel.com` (proxied CNAME),
 * saving the records it replaces as JSON in `--backup` first. `--check` changes nothing and exits 1 on any drift.
 * Cloudflare API token: Keychain `cloudflare-api-token` (Tunnel Edit + DNS Edit); account pinned below.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const account = process.env.CLOUDFLARE_ACCOUNT_ID ?? "4619630cc2fa4da9fb7919dc1bc36889";
const tunnelName = process.env.TUNNEL_NAME ?? "macmini";
const tokenItem = `cloudflared-tunnel-${tunnelName}-token`;
const argv = process.argv.slice(2);
const check = argv.includes("--check");
const backupDir = argv.includes("--backup") ? argv[argv.indexOf("--backup") + 1] : undefined;
const routes = argv.flatMap((arg, i) => (argv[i - 1] === "--route" ? [arg.split("=") as [string, string]] : []));

const keychain = (service: string) => {
  const r = Bun.spawnSync(["/usr/bin/security", "find-generic-password", "-s", service, "-w"]);
  return r.exitCode === 0 ? r.stdout.toString().trim() : "";
};
const apiToken = keychain("cloudflare-api-token");
if (!apiToken) {
  console.error("Keychain item cloudflare-api-token is missing.");
  process.exit(2);
}

type Envelope<T> = { success: boolean; result: T; errors: unknown[] };
async function cf<T>(method: string, path: string, body?: unknown) {
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    method,
    headers: {
      authorization: `Bearer ${apiToken}`,
      "content-type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await response.json()) as Envelope<T>;
  if (!json.success) {
    throw new Error(`${method} ${path} failed: ${JSON.stringify(json.errors)}`);
  }
  return json.result;
}

const drift: string[] = [];
const base = `/accounts/${account}/cfd_tunnel`;

let [tunnel] = await cf<{ id: string; name: string }[]>("GET", `${base}?name=${tunnelName}&is_deleted=false`);
if (!tunnel) {
  if (check) {
    console.log(`tunnel ${tunnelName}: missing`);
    process.exit(3);
  }
  tunnel = await cf("POST", base, { name: tunnelName, config_src: "cloudflare" });
  console.log(`tunnel ${tunnelName}: created ${tunnel.id}`);
}
const tunnelId = tunnel.id;

if (!keychain(tokenItem)) {
  if (check) {
    drift.push(`keychain ${tokenItem}: missing`);
  } else {
    const runToken = await cf<string>("GET", `${base}/${tunnelId}/token`);
    const add = Bun.spawnSync(["/usr/bin/security", "-i"], {
      stdin: new TextEncoder().encode(
        `add-generic-password -U -a ${tunnelName} -s ${tokenItem} -l "cloudflared tunnel ${tunnelName} run token" -w ${runToken}\n`,
      ),
      stdout: "ignore",
    });
    if (add.exitCode !== 0) {
      throw new Error(`could not store ${tokenItem}`);
    }
    console.log(`keychain ${tokenItem}: stored`);
  }
}

type Rule = { hostname?: string; service: string };
const current = await cf<{ config?: { ingress?: Rule[] } } | null>("GET", `${base}/${tunnelId}/configurations`);
const ingress = (current?.config?.ingress ?? []).filter((r) => r.hostname);
let ingressChanged = false;
for (const [hostname, service] of routes) {
  const existing = ingress.find((r) => r.hostname === hostname);
  if (existing?.service === service) {
    continue;
  }
  ingressChanged = true;
  drift.push(`ingress ${hostname}: ${existing?.service ?? "missing"}`);
  if (existing) {
    existing.service = service;
  } else {
    ingress.push({ hostname, service });
  }
}
if (ingressChanged && !check) {
  await cf("PUT", `${base}/${tunnelId}/configurations`, {
    config: { ingress: [...ingress, { service: "http_status:404" }] },
  });
  console.log(`ingress: ${ingress.map((r) => r.hostname).join(", ")}`);
}

type DnsRecord = {
  id: string;
  type: string;
  name: string;
  content: string;
  proxied: boolean;
};
const target = `${tunnelId}.cfargotunnel.com`;
for (const [hostname] of routes) {
  const labels = hostname.split(".");
  let zone: { id: string } | undefined;
  for (let i = 0; i < labels.length - 1 && !zone; i++) {
    [zone] = await cf<{ id: string }[]>("GET", `/zones?name=${labels.slice(i).join(".")}&account.id=${account}`);
  }
  if (!zone) {
    throw new Error(`no zone for ${hostname}`);
  }
  const records = await cf<DnsRecord[]>("GET", `/zones/${zone.id}/dns_records?name=${hostname}`);
  const ok = records.length === 1 && records[0]?.type === "CNAME";
  if (ok && records[0]?.content === target && records[0]?.proxied) {
    continue;
  }
  drift.push(`dns ${hostname}: ${records.map((r) => r.type).join("+") || "none"}`);
  if (check) {
    continue;
  }
  if (backupDir) {
    mkdirSync(backupDir, { recursive: true });
    writeFileSync(
      join(backupDir, `dns-${hostname.split(".")[0]}-before.json`),
      `${JSON.stringify(records, null, 2)}\n`,
    );
  }
  for (const record of records) {
    await cf("DELETE", `/zones/${zone.id}/dns_records/${record.id}`);
  }
  await cf("POST", `/zones/${zone.id}/dns_records`, {
    type: "CNAME",
    name: hostname,
    content: target,
    proxied: true,
    comment: `Cloudflare Tunnel ${tunnelName} (Mac mini)`,
  });
  console.log(`dns ${hostname}: CNAME ${target} (proxied)`);
}

if (check) {
  for (const line of drift) {
    console.log(line);
  }
  console.log(drift.length ? "drift" : `tunnel ${tunnelName}: no drift`);
  process.exit(drift.length ? 1 : 0);
}
console.log(`tunnel ${tunnelName} (${tunnelId}) is configured.`);
