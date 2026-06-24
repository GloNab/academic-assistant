import express from "express";
import cors from "cors";
import { initBlockchain } from "./blockchain.js";
import { loadStore } from "./vectorStore.js";
import announcementRoutes from "./routes/announcements.js";
import documentRoutes from "./routes/documents.js";
import chatRoutes from "./routes/chat.js";
const app = express();
const PORT = Number(process.env.PORT ?? 3001);
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: Date.now(), uptime: Math.round(process.uptime()) });
});
app.use("/api", announcementRoutes);
app.use("/api", documentRoutes);
app.use("/api", chatRoutes);
app.use((_req, res) => {
    res.status(404).json({ error: "Route introuvable" });
});
async function start() {
    try {
        loadStore();
        console.log("📚  VectorStore chargé.");
        await initBlockchain();
        app.listen(PORT, () => {
            console.log(`\n🎓  Academic Assistant API  →  http://localhost:${PORT}\n`);
            console.log("   GET  /api/health");
            console.log("   POST /api/announcement");
            console.log("   GET  /api/announcements?group=MF1");
            console.log("   POST /api/acknowledge/:id");
            console.log("   GET  /api/acknowledgments/:id");
            console.log("   GET  /api/verify/:id?content=...");
            console.log("   POST /api/document");
            console.log("   GET  /api/documents?group=MF1");
            console.log("   POST /api/verify-document");
            console.log("   POST /api/chat\n");
        });
    }
    catch (err) {
        console.error("❌  Échec du démarrage :", err);
        process.exit(1);
    }
}
start();
//# sourceMappingURL=server.js.map