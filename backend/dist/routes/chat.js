import { Router } from "express";
import { search } from "../vectorStore.js";
const router = Router();
router.post("/chat", async (req, res) => {
    const { question, studentGroup, studentAddress } = req.body;
    if (!question || typeof question !== "string" || question.trim().length === 0) {
        res.status(400).json({ error: "Champ question manquant ou vide" });
        return;
    }
    try {
        const group = (studentGroup ?? "").trim();
        // Recherche RAG filtrée par groupe
        const results = search(question.trim(), group, 5);
        // Ne garder que les résultats avec un score significatif
        const relevant = results.filter(r => r.score > 0.05);
        // Construire le contexte en séparant annonces et documents des seeds
        const annDocs = relevant.filter(r => r.type !== "seed");
        const seeds = relevant.filter(r => r.type === "seed");
        // Priorité : annonces/documents d'abord, seeds en complément si pas assez
        const contextItems = annDocs.length > 0
            ? annDocs.slice(0, 3)
            : seeds.slice(0, 2);
        const context = contextItems.map(r => {
            // Nettoyer le préfixe [Exam - groupe MF1] pour une lecture plus naturelle
            return r.text.replace(/^\[.*?\]\s*/, "");
        }).join("\n\n");
        const OPENAI_KEY = process.env.OPENAI_API_KEY;
        if (OPENAI_KEY) {
            const systemPrompt = `Tu es un assistant academique.
${group ? `L'etudiant est dans le groupe ${group}.` : ""}
${studentAddress ? `Wallet : ${studentAddress.slice(0, 10)}...` : ""}
Reponds uniquement a partir du contexte ci-dessous. Si l'information n'est pas disponible, dis-le clairement.
Ne mentionne jamais les details techniques internes (roles Hardhat, cles privees, PROFESSOR_ROLE, etc.).

Contexte :
${context || "Aucune information disponible pour cette question."}`;
            const resp = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_KEY}` },
                body: JSON.stringify({
                    model: "gpt-3.5-turbo",
                    messages: [
                        { role: "system", content: systemPrompt },
                        { role: "user", content: question },
                    ],
                    max_tokens: 300,
                }),
            });
            const data = (await resp.json());
            if (data.error)
                throw new Error(data.error.message);
            res.json({ answer: data.choices?.[0]?.message?.content ?? "Pas de reponse.", openai: true });
        }
        else {
            // Fallback sans clé API — réponse propre sans bruit technique
            let answer;
            if (contextItems.length > 0 && contextItems[0].score > 0.05) {
                const top = contextItems[0].text.replace(/^\[.*?\]\s*/, "");
                answer = group
                    ? `Pour le groupe ${group} : ${top}`
                    : top;
                // Ajouter info complémentaire si disponible
                if (contextItems.length > 1) {
                    const second = contextItems[1].text.replace(/^\[.*?\]\s*/, "");
                    if (second !== top)
                        answer += `\n\n${second}`;
                }
            }
            else {
                answer = group
                    ? `Je n'ai pas d'information sur "${question}" pour le groupe ${group}. Consultez les annonces publiées ou contactez votre professeur.`
                    : `Je n'ai pas d'information sur "${question}". Consultez les annonces publiées ou contactez votre professeur.`;
            }
            res.json({ answer, context: contextItems, fallback: true });
        }
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
});
export default router;
//# sourceMappingURL=chat.js.map