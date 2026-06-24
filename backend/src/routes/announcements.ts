import { Router, type Request, type Response } from "express";
import { verifyMessage, type Address, type Hash } from "viem";
import { hardhat } from "viem/chains";
import {
  getState, ANNOUNCEMENT_LOG_ABI, ACKNOWLEDGMENT_LOG_ABI, HARDHAT_ADDRESSES,
} from "../blockchain.js";
import { addEntry } from "../vectorStore.js";

const router = Router();

router.post("/announcement", async (req: Request, res: Response) => {
  const { content, category, targetGroup, senderIndex } = req.body as {
    content: string; category: string; targetGroup: string; senderIndex?: number;
  };
  if (!content || !category || !targetGroup) {
    res.status(400).json({ error: "Champs manquants : content, category, targetGroup" }); return;
  }
  const encoded = new TextEncoder().encode(content);
  if (encoded.byteLength > 32) {
    res.status(400).json({ error: "Le contenu dépasse 32 octets" }); return;
  }
  const idx = Number(senderIndex ?? 1);
  if (idx < 1 || idx > 4) {
    res.status(400).json({ error: "senderIndex doit être entre 1 et 4" }); return;
  }
  try {
    const { announcementLogAddress, walletClients, publicClient } = getState();
    const padded = new Uint8Array(32);
    padded.set(encoded);
    const contentHash = ("0x" + Buffer.from(padded).toString("hex")) as Hash;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const txHash = await (walletClients[idx] as any).writeContract({
      address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI,
      functionName: "publish", args: [contentHash, category, targetGroup], chain: hardhat,
    });
    await publicClient.waitForTransactionReceipt({ hash: txHash });
    const id = (await publicClient.readContract({
      address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI,
      functionName: "announcementCount",
    })) as bigint;

    // Indexation RAG avec groupe et type corrects
    addEntry(
      `ann-${Number(id)}`,
      `[${category} - groupe ${targetGroup}] ${content}`,
      targetGroup,
      "announcement"
    );

    res.status(201).json({
      id: Number(id), contentHash, content, category, targetGroup,
      author: HARDHAT_ADDRESSES[idx], txHash,
    });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

router.get("/announcements", async (req: Request, res: Response) => {
  const { group } = req.query as { group?: string };
  try {
    const { announcementLogAddress, publicClient } = getState();
    const count = (await publicClient.readContract({
      address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI, functionName: "announcementCount",
    })) as bigint;
    const announcements = [];
    for (let i = 1; i <= Number(count); i++) {
      const ann = (await publicClient.readContract({
        address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI,
        functionName: "getAnnouncement", args: [BigInt(i)],
      })) as { id: bigint; contentHash: Hash; category: string; targetGroup: string; author: Address; timestamp: bigint };
      if (!group || ann.targetGroup.toLowerCase() === group.toLowerCase() || ann.targetGroup.toLowerCase() === "all") {
        announcements.push({
          id: Number(ann.id), contentHash: ann.contentHash, category: ann.category,
          targetGroup: ann.targetGroup, author: ann.author, timestamp: Number(ann.timestamp),
          content: Buffer.from(ann.contentHash.slice(2), "hex").toString("utf-8").replace(/\0/g, ""),
        });
      }
    }
    res.json({ announcements, total: announcements.length });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

router.post("/acknowledge/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) { res.status(400).json({ error: "ID invalide" }); return; }
  const { signature, studentAddress } = req.body as { signature: string; studentAddress: string };
  if (!signature || !studentAddress) {
    res.status(400).json({ error: "Champs manquants : signature, studentAddress" }); return;
  }
  let valid = false;
  try {
    valid = await verifyMessage({
      address: studentAddress as Address,
      message: `I acknowledge announcement ${id}`,
      signature: signature as Hash,
    });
  } catch { valid = false; }
  if (!valid) { res.status(401).json({ error: "Signature invalide (EIP-191)" }); return; }
  try {
    const { acknowledgmentLogAddress, walletClients, publicClient } = getState();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const txHash = await (walletClients[0] as any).writeContract({
      address: acknowledgmentLogAddress, abi: ACKNOWLEDGMENT_LOG_ABI,
      functionName: "acknowledge", args: [BigInt(id)], chain: hardhat,
    });
    await publicClient.waitForTransactionReceipt({ hash: txHash });
    res.json({ success: true, announcementId: id, student: studentAddress, txHash });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("already acknowledged")) { res.status(409).json({ error: "Déjà acquittée" }); return; }
    res.status(500).json({ error: msg });
  }
});

router.get("/verify/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { content } = req.query as { content?: string };
  if (!Number.isInteger(id) || id < 1) { res.status(400).json({ error: "ID invalide" }); return; }
  if (!content) { res.status(400).json({ error: "Paramètre content manquant" }); return; }
  try {
    const encoded = new TextEncoder().encode(content);
    const padded = new Uint8Array(32);
    padded.set(encoded.slice(0, 32));
    const hash = ("0x" + Buffer.from(padded).toString("hex")) as Hash;
    const { announcementLogAddress, publicClient } = getState();
    const verified = (await publicClient.readContract({
      address: announcementLogAddress, abi: ANNOUNCEMENT_LOG_ABI,
      functionName: "verify", args: [BigInt(id), hash],
    })) as boolean;
    res.json({ id, content, hash, verified });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

router.get("/acknowledgments/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) { res.status(400).json({ error: "ID invalide" }); return; }
  try {
    const { acknowledgmentLogAddress, publicClient } = getState();
    const acknowledgers = (await publicClient.readContract({
      address: acknowledgmentLogAddress, abi: ACKNOWLEDGMENT_LOG_ABI,
      functionName: "getAcknowledgers", args: [BigInt(id)],
    })) as Address[];
    res.json({ announcementId: id, acknowledgers, count: acknowledgers.length });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

export default router;
