const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const zlib = require("node:zlib");

const spotDir = path.resolve(__dirname, "..");
const dbPath = path.join(spotDir, "data", "db.json");
const hadDb = fs.existsSync(dbPath);
const origDb = hadDb ? fs.readFileSync(dbPath, "utf8") : null;

if (hadDb) fs.unlinkSync(dbPath);
const { server } = require(path.join(spotDir, "server.js"));

let base = "";
let adminToken = "";
let facultyToken = "";
const roomCode = "TS99";

async function readSseSnapshot(qs) {
  const controller = new AbortController();
  const resp = await fetch(`${base}/api/stream?${qs}`, { signal: controller.signal });
  const reader = resp.body.getReader();
  let buf = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += Buffer.from(value).toString("utf8");
      const m = buf.match(/event: snapshot\ndata: ([^\n]+)\n/);
      if (m) return JSON.parse(m[1]);
    }
  } finally {
    controller.abort();
  }
  throw new Error("No SSE snapshot received");
}

test.before(async () => {
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  if (hadDb) fs.writeFileSync(dbPath, origDb, "utf8");
  else if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
});

test("Client JS scripts compile cleanly and HTML structural invariants hold", () => {
  for (const rel of ["public/app.js", "public/qr.js"]) {
    new vm.Script(fs.readFileSync(path.join(spotDir, rel), "utf8"), { filename: rel });
  }
  const html = fs.readFileSync(path.join(spotDir, "public", "index.html"), "utf8");
  const facControls = html.match(/<div class="faculty-controls">[\s\S]*?<\/div>/);
  assert.ok(facControls && !facControls[0].includes("btn-copy-link"), "btn-copy-link must not sit beside Chime On");

  const qrModal = html.match(/<div class="modal-backdrop hidden" id="qr-modal">[\s\S]*?<\/body>/);
  assert.ok(qrModal && qrModal[0].includes('class="qr-link-label">Link</span>') && qrModal[0].includes('id="btn-copy-link"'));

  const gitignore = fs.readFileSync(path.join(spotDir, ".gitignore"), "utf8");
  assert.match(gitignore, /^\.env$/m, ".gitignore must exclude .env");
});

test("Static assets negotiate gzip compression and ETag 304 caching", async () => {
  const first = await fetch(`${base}/style.css`, { headers: { "Accept-Encoding": "gzip" } });
  assert.equal(first.status, 200);
  const etag = first.headers.get("etag");
  assert.ok(etag, "ETag header missing");

  const cached = await fetch(`${base}/style.css`, { headers: { "If-None-Match": etag } });
  assert.equal(cached.status, 304);
});

test("Admin signup security lock, validation, and classroom setup", async () => {
  const blankPass = await fetch(`${base}/api/admin/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Admin", username: "a@example.edu", password: "    " })
  });
  assert.equal(blankPass.status, 400);

  const first = await (await fetch(`${base}/api/admin/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Sample Admin", username: "admin@example.edu", password: "samplePass123" })
  })).json();
  assert.ok(first.ok && first.token);
  adminToken = first.token;

  const second = await fetch(`${base}/api/admin/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Attacker", username: "evil@example.edu", password: "pass123" })
  });
  assert.equal(second.status, 403);

  const weakCode = await fetch(`${base}/api/admin/faculties`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Admin-Token": adminToken },
    body: JSON.stringify({ name: "Prof. Sample", department: "CS", code: "1" })
  });
  assert.equal(weakCode.status, 400);

  const goodFac = await (await fetch(`${base}/api/admin/faculties`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Admin-Token": adminToken },
    body: JSON.stringify({ name: "Prof. Sample", department: "CS", code: "4567" })
  })).json();
  assert.ok(goodFac.ok);

  const cls = await (await fetch(`${base}/api/admin/classes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Admin-Token": adminToken },
    body: JSON.stringify({ name: "CS-101", roomCode, facultyId: goodFac.faculty.id })
  })).json();
  assert.ok(cls.ok);

  const facAuth = await (await fetch(`${base}/api/faculty/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode, pin: "4567" })
  })).json();
  assert.ok(facAuth.ok && facAuth.token);
  facultyToken = facAuth.token;
});

test("Empty uploads and unauthenticated upvotes are rejected", async () => {
  const emptyFile = await fetch(`${base}/api/resources`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode, facultyToken, fileName: "empty.txt", dataBase64: "data:text/plain;base64," })
  });
  assert.equal(emptyFile.status, 400);

  const post = await (await fetch(`${base}/api/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode, clientId: "s1", rollNo: "23CSD041", type: "doubt", text: "Test <script>alert(1)</script>" })
  })).json();
  assert.ok(post.item && post.item.id);

  const badVote = await fetch(`${base}/api/items/${post.item.id}/upvote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode, clientId: "s2" })
  });
  assert.equal(badVote.status, 400);
});

test("PDF quiz generation, answer secrecy before submission, scoring, and duplicate block", async () => {
  const lectureStream =
    "BT /F1 12 Tf 72 720 Td " +
    "(Normalization eliminates transitive dependencies and reduces redundancy in relational databases.) Tj " +
    "(Primary keys uniquely identify every tuple while foreign keys enforce referential integrity.) Tj " +
    "(ACID transactions guarantee Atomicity, Consistency, Isolation, and Durability during concurrent queries.) Tj " +
    "(Indexing with B-trees accelerates range searches across large ordered database tables.) Tj " +
    "(Deadlocks happen when two transactions hold locks and wait cyclically for each other.) Tj ET";
  const compressed = zlib.deflateSync(Buffer.from(lectureStream, "latin1"));
  const miniPdf = Buffer.concat([
    Buffer.from(`%PDF-1.4\n1 0 obj << /Length ${compressed.length} /Filter /FlateDecode >>\nstream\n`, "latin1"),
    compressed,
    Buffer.from("\nendstream\nendobj\n%%EOF", "latin1")
  ]);
  const pdfB64 = `data:application/pdf;base64,${miniPdf.toString("base64")}`;

  let lastGenerated = null;
  for (const model of ["single", "multiple", "truefalse", "mixed"]) {
    const gen = await (await fetch(`${base}/api/quiz/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Faculty-Token": facultyToken },
      body: JSON.stringify({
        roomCode,
        fileName: "DBMS_Notes.pdf",
        dataBase64: pdfB64,
        difficulty: model === "mixed" ? "hard" : "medium",
        count: 4,
        questionModel: model,
        autoLaunch: false
      })
    })).json();
    assert.ok(gen.ok && gen.quiz.questions.length === 4);
    assert.equal(gen.quiz.launched, false);
    if (model !== "mixed") {
      assert.ok(gen.quiz.questions.every((q) => q.type === model));
    } else {
      assert.ok(new Set(gen.quiz.questions.map((q) => q.type)).size >= 2);
    }
    lastGenerated = gen.quiz;
  }

  await fetch(`${base}/api/student/enter`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode, rollNo: "23CSD041", clientId: "s1" })
  });

  const preLaunch = await readSseSnapshot(`room=${roomCode}&role=student&clientId=s1&rollNo=23CSD041`);
  assert.equal(preLaunch.quiz, null);

  const launched = await (await fetch(`${base}/api/quiz/launch`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Faculty-Token": facultyToken },
    body: JSON.stringify({ roomCode, launched: true })
  })).json();
  assert.ok(launched.ok && launched.quiz.launched);

  const liveSnap = await readSseSnapshot(`room=${roomCode}&role=student&clientId=s1&rollNo=23CSD041`);
  assert.ok(liveSnap.quiz && liveSnap.quiz.questions.every((q) => q.correctIndices === undefined));

  const answers = {};
  for (const q of lastGenerated.questions) answers[q.id] = q.correctIndices;

  const submitted = await (await fetch(`${base}/api/quiz/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode, rollNo: "23CSD041", answers })
  })).json();
  assert.equal(submitted.quiz.mySubmission.score, 4);
  assert.ok(Array.isArray(submitted.quiz.questions[0].correctIndices));

  const dup = await fetch(`${base}/api/quiz/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode, rollNo: "23CSD041", answers })
  });
  assert.equal(dup.status, 409);
});
