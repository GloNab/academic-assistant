import { Router } from "express";
import { createHash } from "crypto";
import { hardhat } from "viem/chains";
import { getState, DOCUMENT_REGISTRY_ABI, HARDHAT_ADDRESSES } from "../blockchain.js";
import { addEntry } from "../vectorStore.js";
const router = Router();
/* POST /api/document ────────────────────────────────────────────────────── */
router.post("/document", async (req, res) => {
    const { fileBase64, filename, targetGroup, senderIndex } = req.body;
    if (!fileBase64 || !filename || !targetGroup) {
        res.status(400).json({ error: "Champs manquants : fileBase64, filename, targetGroup" });
        return;
    }
    const idx = Number(senderIndex ?? 1);
    try {
        const fileBuffer = Buffer.from(fileBase64, "base64");
        const sha256 = createHash("sha256").update(fileBuffer).digest("hex");
        const fileHash = ("0x" + sha256);
        const { documentRegistryAddress, walletClients, publicClient } = getState();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const txHash = await walletClients[idx].writeContract({
            address: documentRegistryAddress, abi: DOCUMENT_REGISTRY_ABI,
            functionName: "register", args: [fileHash, filename, targetGroup], chain: hardhat,
        });
        await publicClient.waitForTransactionReceipt({ hash: txHash });
        const id = (await publicClient.readContract({
            address: documentRegistryAddress, abi: DOCUMENT_REGISTRY_ABI, functionName: "documentCount",
        }));
        // ── Extension : Analyse PDF ───────────────────────────────
        let chunksIndexed = 0;
        const isPDF = filename.toLowerCase().endsWith(".pdf");
        if (isPDF) {
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const pdfModule = (await import("pdf-parse"));
                const pdfParse = pdfModule.default ?? pdfModule;
                const data = await pdfParse(fileBuffer);
                const text = data.text.trim();
                if (text.length > 20) {
                    const chunkSize = 400;
                    const overlap = 80;
                    let pos = 0, ci = 0;
                    while (pos < text.length) {
                        const chunk = text.slice(pos, pos + chunkSize).trim();
                        if (chunk.length > 20) {
                            addEntry(`doc-${Number(id)}-c${ci}`, `${chunk}`, targetGroup, "document");
                            ci++;
                        }
                        pos += chunkSize - overlap;
                    }
                    chunksIndexed = ci;
                    console.log(`📄  "${filename}" : ${chunksIndexed} chunks indexés dans le RAG`);
                }
            }
            catch (e) {
                console.warn(`⚠️  PDF parse échoué pour "${filename}" :`, e.message);
            }
        }
        // Entrée générique toujours ajoutée
        addEntry(`doc-${Number(id)}`, `Document "${filename}" disponible pour le groupe ${targetGroup}.`, targetGroup, "document");
        res.status(201).json({
            id: Number(id), fileHash, filename, targetGroup,
            uploader: HARDHAT_ADDRESSES[idx], txHash,
            pdfExtracted: isPDF, chunksIndexed,
        });
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("already registered")) {
            res.status(409).json({ error: "Ce document est déjà enregistré (hash identique)" });
            return;
        }
        res.status(500).json({ error: msg });
    }
});
/* GET /api/documents?group=... ──────────────────────────────────────────── */
router.get("/documents", async (req, res) => {
    const { group } = req.query;
    try {
        const { documentRegistryAddress, publicClient } = getState();
        const count = (await publicClient.readContract({
            address: documentRegistryAddress, abi: DOCUMENT_REGISTRY_ABI, functionName: "documentCount",
        }));
        const documents = [];
        for (let i = 1; i <= Number(count); i++) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const doc = (await publicClient.readContract({
                address: documentRegistryAddress, abi: DOCUMENT_REGISTRY_ABI,
                functionName: "getDocument", args: [BigInt(i)],
            }));
            if (!group || doc.targetGroup.toLowerCase() === group.toLowerCase()) {
                documents.push({
                    id: Number(doc.id), fileHash: doc.fileHash, filename: doc.filename,
                    targetGroup: doc.targetGroup, uploader: doc.uploader, timestamp: Number(doc.timestamp),
                });
            }
        }
        res.json({ documents, total: documents.length });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
});
/* POST /api/verify-document — vérifie un hash SHA-256 côté étudiant ─────── */
router.post("/verify-document", async (req, res) => {
    const { fileBase64, filename } = req.body;
    if (!fileBase64) {
        res.status(400).json({ error: "fileBase64 manquant" });
        return;
    }
    try {
        const fileBuffer = Buffer.from(fileBase64, "base64");
        const sha256 = createHash("sha256").update(fileBuffer).digest("hex");
        const fileHash = ("0x" + sha256);
        const { documentRegistryAddress, publicClient } = getState();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const [exists, id, docFilename] = (await publicClient.readContract({
            address: documentRegistryAddress, abi: DOCUMENT_REGISTRY_ABI,
            functionName: "verifyDocument", args: [fileHash],
        }));
        res.json({
            fileHash, filename: filename || "",
            verified: exists, documentId: exists ? Number(id) : null,
            registeredFilename: exists ? docFilename : null,
            message: exists
                ? `✅ Document authentique — enregistré on-chain sous le nom "${docFilename}" (ID #${Number(id)})`
                : "❌ Ce document n'est pas enregistré on-chain ou a été modifié.",
        });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
});
export default router;
//# sourceMappingURL=documents.js.map