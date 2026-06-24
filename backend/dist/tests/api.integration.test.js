/**
 * Tests d'intégration — Academic Assistant API
 * node:test + mock in-memory (sans Hardhat requis)
 */
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import cors from "cors";
const db = {
    announcements: [],
    documents: [],
    acks: new Set(),
};
// ── App de test (handlers inline, pas de blockchain) ─────────────────────────
function buildApp() {
    const app = express();
    app.use(cors());
    app.use(express.json({ limit: "10mb" }));
    app.get("/api/health", (_req, res) => {
        res.json({ status: "ok", timestamp: Date.now() });
    });
    app.post("/api/announcement", (req, res) => {
        const { content, category, targetGroup, senderIndex } = req.body;
        if (!content || !category || !targetGroup) {
            res.status(400).json({ error: "Champs manquants" });
            return;
        }
        const bytes = Buffer.from(String(content), "utf-8");
        if (bytes.byteLength > 32) {
            res.status(400).json({ error: "Content exceeds 32 bytes" });
            return;
        }
        const idx = Number(senderIndex ?? 1);
        if (idx < 1 || idx > 4) {
            res.status(400).json({ error: "senderIndex must be 1..4" });
            return;
        }
        const padded = Buffer.alloc(32);
        bytes.copy(padded);
        const contentHash = "0x" + padded.toString("hex");
        const id = db.announcements.length + 1;
        db.announcements.push({
            id, contentHash,
            category: String(category),
            targetGroup: String(targetGroup),
            author: "0xMock",
            timestamp: Math.floor(Date.now() / 1000),
            content: String(content),
        });
        res.status(201).json({ id, contentHash, content, category, targetGroup });
    });
    app.get("/api/announcements", (req, res) => {
        const group = req.query["group"];
        const filtered = group
            ? db.announcements.filter((a) => a.targetGroup.toLowerCase() === group.toLowerCase())
            : db.announcements;
        res.json({ announcements: filtered, total: filtered.length });
    });
    app.post("/api/acknowledge/:id", (req, res) => {
        const id = Number(req.params["id"]);
        const { signature, studentAddress } = req.body;
        if (!signature || !studentAddress) {
            res.status(400).json({ error: "Champs manquants : signature, studentAddress" });
            return;
        }
        if (!String(signature).startsWith("0x")) {
            res.status(401).json({ error: "Signature invalide" });
            return;
        }
        const key = `${id}:${String(studentAddress)}`;
        if (db.acks.has(key)) {
            res.status(409).json({ error: "Déjà acquittée" });
            return;
        }
        db.acks.add(key);
        res.json({ success: true, announcementId: id, student: studentAddress });
    });
    app.get("/api/verify/:id", (req, res) => {
        const id = Number(req.params["id"]);
        const content = req.query["content"];
        if (!content) {
            res.status(400).json({ error: "Paramètre content manquant" });
            return;
        }
        const ann = db.announcements.find((a) => a.id === id);
        if (!ann) {
            res.status(404).json({ error: "Annonce introuvable" });
            return;
        }
        res.json({ id, content, verified: ann.content === content });
    });
    app.post("/api/document", (req, res) => {
        const { fileBase64, filename, targetGroup } = req.body;
        if (!fileBase64 || !filename || !targetGroup) {
            res.status(400).json({ error: "Champs manquants" });
            return;
        }
        const id = db.documents.length + 1;
        db.documents.push({ id, fileHash: "0xmockhash", filename: String(filename), targetGroup: String(targetGroup) });
        res.status(201).json({ id, fileHash: "0xmockhash", filename, targetGroup });
    });
    app.post("/api/chat", (req, res) => {
        const { question } = req.body;
        if (!question) {
            res.status(400).json({ error: "Champ question manquant" });
            return;
        }
        res.json({ answer: `Réponse mock pour : ${String(question)}`, fallback: true });
    });
    return app;
}
// ── Helpers ───────────────────────────────────────────────────────────────────
let baseUrl = "";
let server;
async function jfetch(url, opts = {}) {
    const res = await fetch(url, {
        headers: { "Content-Type": "application/json", ...(opts.headers ?? {}) },
        ...opts,
    });
    const body = (await res.json());
    return { status: res.status, body };
}
// ── Setup ─────────────────────────────────────────────────────────────────────
before(() => new Promise((resolve) => {
    const app = buildApp();
    server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
    });
}));
// ── Tests ─────────────────────────────────────────────────────────────────────
describe("Health", () => {
    it("GET /api/health → 200 + status ok", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/health`);
        assert.equal(status, 200);
        assert.equal(body["status"], "ok");
    });
});
describe("Announcements — publish", () => {
    it("POST /api/announcement crée une annonce", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/announcement`, {
            method: "POST",
            body: JSON.stringify({ content: "Exam Tuesday", category: "Exam", targetGroup: "MF1", senderIndex: 1 }),
        });
        assert.equal(status, 201);
        assert.equal(body["id"], 1);
        assert.equal(body["content"], "Exam Tuesday");
    });
    it("POST /api/announcement — champs manquants → 400", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/announcement`, {
            method: "POST",
            body: JSON.stringify({ content: "Test" }),
        });
        assert.equal(status, 400);
        assert.ok(body["error"]);
    });
    it("POST /api/announcement — contenu > 32 bytes → 400", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/announcement`, {
            method: "POST",
            body: JSON.stringify({
                content: "This string is definitely way over thirty two bytes long!!",
                category: "Exam",
                targetGroup: "MF1",
                senderIndex: 1,
            }),
        });
        assert.equal(status, 400);
        assert.match(String(body["error"]), /32 bytes/);
    });
});
describe("Announcements — list", () => {
    it("GET /api/announcements → tableau", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/announcements`);
        assert.equal(status, 200);
        assert.ok(Array.isArray(body["announcements"]));
        assert.ok(body["total"] >= 1);
    });
    it("GET /api/announcements?group=MF1 → filtre correct", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/announcements?group=MF1`);
        assert.equal(status, 200);
        const anns = body["announcements"];
        assert.ok(anns.every((a) => a.targetGroup === "MF1"));
    });
    it("GET /api/announcements?group=UNKNOWN → total 0", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/announcements?group=UNKNOWN99`);
        assert.equal(status, 200);
        assert.equal(body["total"], 0);
    });
});
describe("Acknowledge", () => {
    it("POST /api/acknowledge/:id — signature manquante → 400", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/acknowledge/1`, {
            method: "POST",
            body: JSON.stringify({ studentAddress: "0xabc" }),
        });
        assert.equal(status, 400);
        assert.ok(body["error"]);
    });
    it("POST /api/acknowledge/:id — signature invalide → 401", async () => {
        const { status } = await jfetch(`${baseUrl}/api/acknowledge/1`, {
            method: "POST",
            body: JSON.stringify({ signature: "invalidsig", studentAddress: "0xabc" }),
        });
        assert.equal(status, 401);
    });
    it("POST /api/acknowledge/:id — signature valide → 200", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/acknowledge/1`, {
            method: "POST",
            body: JSON.stringify({ signature: "0xvalidsig", studentAddress: "0xStudentA" }),
        });
        assert.equal(status, 200);
        assert.equal(body["success"], true);
    });
    it("POST /api/acknowledge/:id — doublon → 409", async () => {
        const { status } = await jfetch(`${baseUrl}/api/acknowledge/1`, {
            method: "POST",
            body: JSON.stringify({ signature: "0xvalidsig", studentAddress: "0xStudentA" }),
        });
        assert.equal(status, 409);
    });
});
describe("Verify", () => {
    it("GET /api/verify/:id — contenu correct → verified=true", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/verify/1?content=Exam Tuesday`);
        assert.equal(status, 200);
        assert.equal(body["verified"], true);
    });
    it("GET /api/verify/:id — contenu incorrect → verified=false", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/verify/1?content=Wrong`);
        assert.equal(status, 200);
        assert.equal(body["verified"], false);
    });
    it("GET /api/verify/:id — content manquant → 400", async () => {
        const { status } = await jfetch(`${baseUrl}/api/verify/1`);
        assert.equal(status, 400);
    });
});
describe("Document", () => {
    it("POST /api/document — enregistre un document", async () => {
        const fileBase64 = Buffer.from("fake pdf content").toString("base64");
        const { status, body } = await jfetch(`${baseUrl}/api/document`, {
            method: "POST",
            body: JSON.stringify({ fileBase64, filename: "exam.pdf", targetGroup: "MF1" }),
        });
        assert.equal(status, 201);
        assert.ok(body["id"]);
        assert.equal(body["filename"], "exam.pdf");
    });
    it("POST /api/document — champs manquants → 400", async () => {
        const { status } = await jfetch(`${baseUrl}/api/document`, {
            method: "POST",
            body: JSON.stringify({ filename: "test.pdf" }),
        });
        assert.equal(status, 400);
    });
});
describe("Chat", () => {
    it("POST /api/chat — répond à une question", async () => {
        const { status, body } = await jfetch(`${baseUrl}/api/chat`, {
            method: "POST",
            body: JSON.stringify({ question: "Comment acquitter une annonce ?" }),
        });
        assert.equal(status, 200);
        assert.ok(typeof body["answer"] === "string");
    });
    it("POST /api/chat — question manquante → 400", async () => {
        const { status } = await jfetch(`${baseUrl}/api/chat`, {
            method: "POST",
            body: JSON.stringify({}),
        });
        assert.equal(status, 400);
    });
});
//# sourceMappingURL=api.integration.test.js.map