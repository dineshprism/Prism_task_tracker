import bcrypt from "bcryptjs";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { MongoClient, ObjectId } from "mongodb";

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

const DEMO_PASSWORD = "Password123!";

const usersData = [
  { email: "admin@prism.app", name: "Aarav Kapoor", role: "admin", title: "Founder & CEO", skills: ["Leadership", "Strategy", "Product"], phone: "+91 98765 43210", github: "https://github.com/aarav-kapoor", linkedin: "https://linkedin.com/in/aarav-kapoor" },
  { email: "priya@prism.app", name: "Priya Iyer", role: "prism", title: "Design Lead", skills: ["Figma", "Branding", "UX Research"], phone: "+91 98765 43211", github: "https://github.com/priya-iyer", linkedin: "https://linkedin.com/in/priya-iyer" },
  { email: "rahul@prism.app", name: "Rahul Mehta", role: "prism", title: "Senior Engineer", skills: ["React", "TypeScript", "Postgres"], phone: "+91 98765 43212", github: "https://github.com/rahul-mehta", linkedin: "https://linkedin.com/in/rahul-mehta" },
  { email: "ananya@prism.app", name: "Ananya Rao", role: "prism", title: "Product Manager", skills: ["Roadmapping", "Analytics", "User Interviews"], phone: "+91 98765 43213", github: "https://github.com/ananya-rao", linkedin: "https://linkedin.com/in/ananya-rao" },
  { email: "vikram@prism.app", name: "Vikram Singh", role: "prism", title: "DevOps Engineer", skills: ["AWS", "CI/CD", "Kubernetes"], phone: "+91 98765 43214", github: "https://github.com/vikram-singh", linkedin: "https://linkedin.com/in/vikram-singh" },
  { email: "intern.neha@prism.app", name: "Neha Joshi", role: "intern", title: "Frontend Intern", skills: ["React", "Tailwind", "HTML"], phone: "+91 98765 43215", github: "https://github.com/neha-joshi", linkedin: "https://linkedin.com/in/neha-joshi" },
  { email: "intern.arjun@prism.app", name: "Arjun Verma", role: "intern", title: "Backend Intern", skills: ["Node.js", "SQL", "REST APIs"], phone: "+91 98765 43216", github: "https://github.com/arjun-verma", linkedin: "https://linkedin.com/in/arjun-verma" },
  { email: "intern.sara@prism.app", name: "Sara Khan", role: "intern", title: "Design Intern", skills: ["Figma", "Illustration", "Prototyping"], phone: "+91 98765 43217", github: "https://github.com/sara-khan", linkedin: "https://linkedin.com/in/sara-khan" },
  { email: "intern.kabir@prism.app", name: "Kabir Nair", role: "intern", title: "Marketing Intern", skills: ["Copywriting", "SEO", "Social Media"], phone: "+91 98765 43218", github: "https://github.com/kabir-nair", linkedin: "https://linkedin.com/in/kabir-nair" },
];

async function main() {
  const client = new MongoClient(connectionString);
  await client.connect();
  const db = client.db("prism");

  const users = db.collection("users");
  const teams = db.collection("teams");
  const tasks = db.collection("tasks");

  const existing = await users.countDocuments();
  if (existing > 0) {
    console.log(`Database already has ${existing} users — skipping seed (use --force to reset).`);
    if (!process.argv.includes("--force")) {
      await client.close();
      return;
    }
    await Promise.all([users.deleteMany({}), teams.deleteMany({}), tasks.deleteMany({})]);
    console.log("Cleared collections.");
  }

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const now = new Date();
  const byEmail = {};

  for (const u of usersData) {
    const id = new ObjectId().toHexString();
    byEmail[u.email] = id;
    await users.insertOne({
      _id: id,
      email: u.email,
      password_hash: hash,
      full_name: u.name,
      avatar_url: null,
      title: u.title,
      bio: `Member of the Prism team — ${u.title}`,
      skills: u.skills,
      phone: u.phone ?? null,
      github_url: u.github ?? null,
      linkedin_url: u.linkedin ?? null,
      roles: [u.role],
      created_at: now,
      updated_at: now,
    });
  }

  const adminId = byEmail["admin@prism.app"];
  const teamDesign = new ObjectId().toHexString();
  const teamEng = new ObjectId().toHexString();
  const teamGrowth = new ObjectId().toHexString();

  await teams.insertMany([
    {
      _id: teamDesign,
      name: "Design Guild",
      description: "Brand, product design and visual identity.",
      color: "#6366f1",
      created_by: adminId,
      member_ids: [byEmail["priya@prism.app"], byEmail["intern.sara@prism.app"], adminId],
      created_at: now,
    },
    {
      _id: teamEng,
      name: "Engineering",
      description: "Platform, infra and product engineering.",
      color: "#0ea5e9",
      created_by: adminId,
      member_ids: [
        byEmail["rahul@prism.app"],
        byEmail["vikram@prism.app"],
        byEmail["intern.neha@prism.app"],
        byEmail["intern.arjun@prism.app"],
        adminId,
        byEmail["priya@prism.app"],
      ],
      created_at: now,
    },
    {
      _id: teamGrowth,
      name: "Growth Lab",
      description: "Marketing, content and growth experiments.",
      color: "#10b981",
      created_by: adminId,
      member_ids: [byEmail["ananya@prism.app"], byEmail["intern.kabir@prism.app"], adminId, byEmail["intern.neha@prism.app"]],
      created_at: now,
    },
  ]);

  const taskDefs = [
    ["Redesign onboarding flow", "Three-step welcome with progress indicator.", "unassigned", "high", teamDesign, ["priya@prism.app"], "admin@prism.app", 5, 0],
    ["Dark mode polish pass", "Audit all surfaces for contrast.", "in_progress", "medium", teamDesign, ["intern.sara@prism.app"], "priya@prism.app", 3, 0],
    ["Marketing site hero illustration", "SVG hero with subtle animation.", "in_review", "medium", teamDesign, ["priya@prism.app"], "admin@prism.app", 1, 0],
    ["Icon library v2", "Replace stroke icons with duotone set.", "completed", "low", teamDesign, ["intern.sara@prism.app"], "priya@prism.app", -2, 0],
    ["Realtime sync for board", "Wire realtime channel for tasks.", "in_progress", "urgent", teamEng, ["rahul@prism.app", "priya@prism.app", "intern.neha@prism.app"], "admin@prism.app", 2, 1],
    ["CI pipeline hardening", "Cache deps and parallelize jobs.", "unassigned", "medium", teamEng, ["vikram@prism.app", "intern.arjun@prism.app"], "vikram@prism.app", 7, 1],
    ["Profile API endpoints", "/api/profile read+write.", "in_review", "high", teamEng, ["intern.arjun@prism.app"], "rahul@prism.app", 4, 1],
    ["Component library docs", "Storybook + MDX setup.", "in_progress", "low", teamEng, ["intern.neha@prism.app"], "rahul@prism.app", 6, 2],
    ["Migrate to edge runtime", "Move SSR handlers to workerd.", "completed", "high", teamEng, ["vikram@prism.app"], "admin@prism.app", -5, 1],
    ["Launch announcement blog", "1200-word post + social cards.", "unassigned", "high", teamGrowth, ["intern.kabir@prism.app", "ananya@prism.app", "intern.sara@prism.app"], "ananya@prism.app", 3, 2],
    ["SEO audit Q3", "Lighthouse + keyword coverage.", "in_progress", "medium", teamGrowth, ["intern.kabir@prism.app"], "ananya@prism.app", 8, 3],
    ["Customer interviews", "Schedule 5 design partners.", "in_review", "medium", teamGrowth, ["ananya@prism.app"], "admin@prism.app", 4, 2],
    ["Pricing page experiment", "A/B test 2 layouts.", "completed", "low", teamGrowth, ["ananya@prism.app"], "admin@prism.app", -1, 2],
  ];

  for (const [title, desc, status, priority, teamId, assigneeEmails, creatorEmail, dueDays, position] of taskDefs) {
    const assigneeIds = assigneeEmails.map((e) => byEmail[e]);
    const teamIds =
      title === "Realtime sync for board"
        ? [teamEng, teamDesign]
        : title === "Launch announcement blog"
          ? [teamGrowth, teamDesign]
          : title === "CI pipeline hardening"
            ? [teamEng, teamGrowth]
            : [teamId];

    await tasks.insertOne({
      _id: new ObjectId().toHexString(),
      title,
      description: desc,
      status,
      priority,
      team_ids: teamIds,
      assignee_ids: assigneeIds,
      created_by: byEmail[creatorEmail],
      due_date: new Date(now.getTime() + dueDays * 86400000),
      position,
      created_at: now,
      updated_at: now,
    });
  }

  console.log(`Seeded ${usersData.length} users, 3 teams, ${taskDefs.length} tasks.`);
  console.log(`Demo password: ${DEMO_PASSWORD}`);
  await client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
