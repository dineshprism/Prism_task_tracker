/** One-time fix: lowercase all user emails in MongoDB. */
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

const client = new MongoClient(connectionString);
await client.connect();
const users = client.db("prism").collection("users");
const all = await users.find({}).toArray();
let updated = 0;
for (const u of all) {
  const lower = u.email.trim().toLowerCase();
  if (u.email !== lower) {
    await users.updateOne({ _id: u._id }, { $set: { email: lower } });
    updated++;
  }
}
console.log(`Normalized ${updated} email(s).`);
await client.close();
