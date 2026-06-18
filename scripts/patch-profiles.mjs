/** Patch existing demo users with contact fields (no full reseed). */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { MongoClient } from "mongodb";

function loadEnv(name) {
  const path = join(process.cwd(), name);
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (!m) continue;
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[m[1].trim()]) process.env[m[1].trim()] = val;
  }
}

loadEnv(".env");
loadEnv("atlas-credentials.env");

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI not set");
  process.exit(1);
}

const connectionString = uri.includes("?") ? uri : `${uri}/prism?retryWrites=true&w=majority`;

const patches = [
  { email: "admin@prism.app", phone: "+91 98765 43210", github_url: "https://github.com/aarav-kapoor", linkedin_url: "https://linkedin.com/in/aarav-kapoor" },
  { email: "priya@prism.app", phone: "+91 98765 43211", github_url: "https://github.com/priya-iyer", linkedin_url: "https://linkedin.com/in/priya-iyer" },
  { email: "rahul@prism.app", phone: "+91 98765 43212", github_url: "https://github.com/rahul-mehta", linkedin_url: "https://linkedin.com/in/rahul-mehta" },
  { email: "intern.neha@prism.app", phone: "+91 98765 43215", github_url: "https://github.com/neha-joshi", linkedin_url: "https://linkedin.com/in/neha-joshi" },
  { email: "intern.sara@prism.app", phone: "+91 98765 43217", github_url: "https://github.com/sara-khan", linkedin_url: "https://linkedin.com/in/sara-khan" },
];

const client = new MongoClient(connectionString);
await client.connect();
const users = client.db("prism").collection("users");

for (const p of patches) {
  const r = await users.updateOne(
    { email: p.email },
    { $set: { phone: p.phone, github_url: p.github_url, linkedin_url: p.linkedin_url } },
  );
  console.log(p.email, r.matchedCount ? "updated" : "not found");
}

await client.close();
console.log("Done.");
