import { Router } from "express";
import { verifyMessage } from "viem";
import { hardhat } from "viem/chains";
import { getState, ANNOUNCEMENT_LOG_ABI, ACKNOWLEDGMENT_LOG_ABI, HARDHAT_ADDRESSES, } from "../blockchain.js";
import { addEntry } from "../vectorStore.js";
const router = Router();
router.post("/announcement", async (req, res) => {
    const { content, category, targetGroup, senderIndex } = req.body;
    if (!content || !category || !targetGroup) {
        res.status(400).json({ error: "Champs manquants : content, category, targetGroup" });
        return;
    }
    const encoded = new TextEncoder().encode(content);
    if (encoded.byteLength > 32) {
        res.status(400).json({ error: "Le contenu dépasse 32 octets" });
        return;
    }
    const idx = Number(senderIndex ?? 1);
    if (idx < 1 || idx > 4) {
        res.status(400).json({ error: "senderIndex doit être entre 1 et 4" });
        return;
    }
    try {
        const { announcementLogAddress, walletClients, publicClient } = getState();
        const padded = new Uint8Array(32);
        padded.set(encoded);
        const contentHash = ("0x" + Buffer.from(padded).toString("hex"));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const txHash = await walletClients[idx].writeContract({
            address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI,
            functionName: "publish", args: [contentHash, category, targetGroup], chain: hardhat,
        });
        await publicClient.waitForTransactionReceipt({ hash: txHash });
        const id = (await publicClient.readContract({
            address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI,
            functionName: "announcementCount",
        }));
        // Indexation RAG avec groupe et type corrects
        addEntry(`ann-${Number(id)}`, `[${category} - groupe ${targetGroup}] ${content}`, targetGroup, "announcement");
        res.status(201).json({
            id: Number(id), contentHash, content, category, targetGroup,
            author: HARDHAT_ADDRESSES[idx], txHash,
        });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
});
router.get("/announcements", async (req, res) => {
    const { group } = req.query;
    try {
        const { announcementLogAddress, publicClient } = getState();
        const count = (await publicClient.readContract({
            address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI, functionName: "announcementCount",
        }));
        const announcements = [];
        for (let i = 1; i <= Number(count); i++) {
            const ann = (await publicClient.readContract({
                address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI,
                functionName: "getAnnouncement", args: [BigInt(i)],
            }));
            if (!group || ann.targetGroup.toLowerCase() === group.toLowerCase() || ann.targetGroup.toLowerCase() === "all") {
                announcements.push({
                    id: Number(ann.id), contentHash: ann.contentHash, category: ann.category,
                    targetGroup: ann.targetGroup, author: ann.author, timestamp: Number(ann.timestamp),
                    content: Buffer.from(ann.contentHash.slice(2), "hex").toString("utf-8").replace(/\0/g, ""),
                });
            }
        }
        res.json({ announcements, total: announcements.length });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
});
router.post("/acknowledge/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        res.status(400).json({ error: "ID invalide" });
        return;
    }
    const { signature, studentAddress } = req.body;
    if (!signature || !studentAddress) {
        res.status(400).json({ error: "Champs manquants : signature, studentAddress" });
        return;
    }
    let valid = false;
    try {
        valid = await verifyMessage({
            address: studentAddress,
            message: `I acknowledge announcement ${id}`,
            signature: signature,
        });
    }
    catch {
        valid = false;
    }
    if (!valid) {
        res.status(401).json({ error: "Signature invalide (EIP-191)" });
        return;
    }
    try {
        const { acknowledgmentLogAddress, walletClients, publicClient } = getState();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const txHash = await walletClients[0].writeContract({
            address: acknowledgmentLogAddress, abi: ACKNOWLEDGMENT_LOG_ABI,
            functionName: "acknowledge", args: [BigInt(id)], chain: hardhat,
        });
        await publicClient.waitForTransactionReceipt({ hash: txHash });
        res.json({ success: true, announcementId: id, student: studentAddress, txHash });
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("already acknowledged")) {
            res.status(409).json({ error: "Déjà acquittée" });
            return;
        }
        res.status(500).json({ error: msg });
    }
});
router.get("/verify/:id", async (req, res) => {
    const id = Number(req.params.id);
    const { content } = req.query;
    if (!Number.isInteger(id) || id < 1) {
        res.status(400).json({ error: "ID invalide" });
        return;
    }
    if (!content) {
        res.status(400).json({ error: "Paramètre content manquant" });
        return;
    }
    try {
        const encoded = new TextEncoder().encode(content);
        const padded = new Uint8Array(32);
        padded.set(encoded.slice(0, 32));
        const hash = ("0x" + Buffer.from(padded).toString("hex"));
        const { announcementLogAddress, publicClient } = getState();
        const verified = (await publicClient.readContract({
            address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI,
            functionName: "verify", args: [BigInt(id), hash],
        }));
        res.json({ id, content, hash, verified });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
});
router.get("/acknowledgments/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        res.status(400).json({ error: "ID invalide" });
        return;
    }
    try {
        const { acknowledgmentLogAddress, publicClient } = getState();
        const acknowledgers = (await publicClient.readContract({
            address: acknowledgmentLogAddress, abi: ACKNOWLEDGMENT_LOG_ABI,
            functionName: "getAcknowledgers", args: [BigInt(id)],
        }));
        res.json({ announcementId: id, acknowledgers, count: acknowledgers.length });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
});
export default router;
//# sourceMappingURL=announcements.js.map