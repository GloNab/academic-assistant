/**
 * VectorStore — RAG TF-IDF local
 * Stockage JSON, similarité cosinus, seed minimaliste sans bruit technique.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, "../../data");
const STORE_PATH = resolve(DATA_DIR, "vectorStore.json");
let store = [];
function tokenize(text) {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter(t => t.length > 1);
}
function buildTF(tokens) {
    const tf = {};
    for (const t of tokens)
        tf[t] = (tf[t] ?? 0) + 1;
    return tf;
}
function cosine(a, b) {
    let dot = 0, na = 0, nb = 0;
    for (const k in a) {
        na += a[k] ** 2;
        if (k in b)
            dot += a[k] * b[k];
    }
    for (const k in b)
        nb += b[k] ** 2;
    return na === 0 || nb === 0 ? 0 : dot / (Math.sqrt(na) * Math.sqrt(nb));
}
// Seed minimaliste — seulement des infos utiles aux étudiants, sans détails techniques
const SEED = [
    {
        id: "seed-1",
        text: "Pour acquitter une annonce, cliquez sur le bouton J'ai lu dans l'espace etudiant et signez avec MetaMask.",
        group: "all",
        type: "seed",
    },
    {
        id: "seed-2",
        text: "Les documents deposes par le professeur sont verifiables dans l'onglet Verifier de l'espace etudiant.",
        group: "all",
        type: "seed",
    },
    {
        id: "seed-3",
        text: "Pour filtrer les annonces par groupe, entrez votre groupe dans le champ Mon groupe et cliquez Appliquer.",
        group: "all",
        type: "seed",
    },
];
export function loadStore() {
    if (!existsSync(DATA_DIR))
        mkdirSync(DATA_DIR, { recursive: true });
    if (existsSync(STORE_PATH)) {
        try {
            const raw = JSON.parse(readFileSync(STORE_PATH, "utf-8"));
            // Migrer les anciennes entrées sans champ group/type
            store = raw.map(e => ({
                ...e,
                group: e.group ?? "all",
                type: e.type ?? "seed",
            }));
            // Supprimer les anciennes seed techniques si présentes
            store = store.filter(e => !e.text.includes("PROFESSOR_ROLE est requis") &&
                !e.text.includes("Hardhat #1 et #2") &&
                !e.text.includes("accounts Hardhat") &&
                !e.text.includes("keccak256"));
            if (store.length === 0)
                store = buildSeed();
            saveStore();
        }
        catch {
            store = buildSeed();
        }
    }
    else {
        store = buildSeed();
        saveStore();
    }
}
function buildSeed() {
    return SEED.map(e => ({ ...e, terms: buildTF(tokenize(e.text)) }));
}
export function saveStore() {
    if (!existsSync(DATA_DIR))
        mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
}
export function addEntry(id, text, group = "all", type = "document") {
    const existing = store.findIndex(e => e.id === id);
    const entry = { id, text, group, type, terms: buildTF(tokenize(text)) };
    if (existing >= 0)
        store[existing] = entry;
    else
        store.push(entry);
    saveStore();
}
export function search(query, studentGroup = "", topK = 4) {
    const qTerms = buildTF(tokenize(query));
    return store
        .filter(e => {
        // Filtrage par groupe : inclure "all" + groupe de l'étudiant + seed
        if (e.type === "seed")
            return true;
        if (!studentGroup)
            return true;
        return e.group.toLowerCase() === studentGroup.toLowerCase() ||
            e.group.toLowerCase() === "all";
    })
        .map(e => ({ id: e.id, text: e.text, score: cosine(qTerms, e.terms), group: e.group, type: e.type }))
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
}
//# sourceMappingURL=vectorStore.js.map