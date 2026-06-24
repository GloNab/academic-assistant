#!/usr/bin/env node
/**
 * Academic Assistant — API smoke tests (16 tests)
 * Run: node scripts/api_test.js  (backend doit tourner sur :3001)
 */
const BASE = "http://localhost:3001";
let passed = 0, failed = 0;

async function jfetch(url, opts = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts,
  });
  let body;
  try { body = await res.json(); } catch { body = {}; }
  return { status: res.status, body };
}

function test(name, condition, detail = "") {
  if (condition) { console.log(`  ✅  ${name}`); passed++; }
  else           { console.log(`  ❌  ${name}${detail ? " — " + detail : ""}`); failed++; }
}

async function run() {
  console.log("═══════════════════════════════════════════");
  console.log("  Academic Assistant — API Test Suite");
  console.log("═══════════════════════════════════════════\n");

  console.log("▶ Health");
  const health = await jfetch(`${BASE}/api/health`);
  test("GET /api/health → 200",       health.status === 200);
  test("health.status === 'ok'",       health.body.status === "ok");

  console.log("\n▶ Publish announcement");
  const pub1 = await jfetch(`${BASE}/api/announcement`, {
    method: "POST",
    body: JSON.stringify({ content: "Exam mardi", category: "Exam", targetGroup: "MF1", senderIndex: 1 }),
  });
  test("POST /api/announcement → 201",     pub1.status === 201, JSON.stringify(pub1.body));
  test("response has id",                  typeof pub1.body.id === "number");
  test("response has contentHash",         typeof pub1.body.contentHash === "string");
  const announcementId = pub1.body.id;

  console.log("\n▶ Validation");
  const badPub = await jfetch(`${BASE}/api/announcement`, {
    method: "POST", body: JSON.stringify({ content: "X" }),
  });
  test("POST missing fields → 400",        badPub.status === 400);

  const longPub = await jfetch(`${BASE}/api/announcement`, {
    method: "POST",
    body: JSON.stringify({ content: "This string is way over thirty two bytes long!!", category: "X", targetGroup: "MF1", senderIndex: 1 }),
  });
  test("POST content > 32 bytes → 400",    longPub.status === 400);

  console.log("\n▶ List announcements");
  const list = await jfetch(`${BASE}/api/announcements`);
  test("GET /api/announcements → 200",     list.status === 200);
  test("response has announcements array", Array.isArray(list.body.announcements));

  const listF = await jfetch(`${BASE}/api/announcements?group=MF1`);
  test("GET /api/announcements?group → 200", listF.status === 200);

  console.log("\n▶ Acknowledge");
  const badAck = await jfetch(`${BASE}/api/acknowledge/${announcementId}`, {
    method: "POST", body: JSON.stringify({ studentAddress: "0xabc" }),
  });
  test("POST acknowledge missing sig → 400",  badAck.status === 400);

  const badSig = await jfetch(`${BASE}/api/acknowledge/${announcementId}`, {
    method: "POST", body: JSON.stringify({ signature: "invalidsig", studentAddress: "0xabc" }),
  });
  test("POST acknowledge invalid sig → 401",  badSig.status === 401);

  console.log("\n▶ Verify announcement");
  const verOk = await jfetch(`${BASE}/api/verify/${announcementId}?content=Exam mardi`);
  test("GET /api/verify/:id → 200",           verOk.status === 200);
  test("verify correct → verified=true",      verOk.body.verified === true);

  const verBad = await jfetch(`${BASE}/api/verify/${announcementId}?content=WrongContent`);
  test("verify wrong → verified=false",       verBad.body.verified === false);

  const verNo = await jfetch(`${BASE}/api/verify/${announcementId}`);
  test("verify no content → 400",             verNo.status === 400);

  console.log("\n▶ Document");
  const docPub = await jfetch(`${BASE}/api/document`, {
    method: "POST",
    body: JSON.stringify({ fileBase64: Buffer.from("test content").toString("base64"), filename: "test.txt", targetGroup: "MF1", senderIndex: 1 }),
  });
  test("POST /api/document → 201",            docPub.status === 201, JSON.stringify(docPub.body));

  console.log("\n═══════════════════════════════════════════");
  const total = passed + failed;
  console.log(`  Results: ${passed}/${total} passed  |  ${failed} failed`);
  console.log("═══════════════════════════════════════════\n");
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(err => { console.error("❌ Error:", err.message); process.exit(1); });
