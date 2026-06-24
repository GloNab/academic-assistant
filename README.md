# 🌿 Academic Assistant DApp

Plateforme académique décentralisée sur Ethereum (réseau Hardhat local).

## Stack technique
- **Solidity 0.8.28** + OpenZeppelin v5 : 4 smart contracts
- **Backend** : Node.js + TypeScript + Express + viem
- **Frontend** : HTML/CSS/JS vanilla + MetaMask
- **Tests contrats** : Hardhat + viem (hardhat-viem)
- **Tests API** : 16 smoke tests + suite node:test integration

---

## 🚀 Démarrage rapide

### Terminal 1 — Nœud Hardhat
```bash
cd academic-assistant
npm install
npx hardhat compile
npx hardhat node
```

### Terminal 2 — Backend
```bash
cd academic-assistant/backend
npm install
npm run build
npm start
```

### Terminal 3 — Tests API (optionnel)
```bash
node scripts/api_test.js
```

### Terminal 4 — Tests contrats (optionnel)
```bash
npx hardhat test
```

### Frontend
```bash
cd academic-assistant/frontend
npx serve .
```

- 🎓 **Professeur** : http://localhost:3000/professor/index.html
- 📚 **Étudiant**   : http://localhost:3000/student/index.html
- 📊 **Dashboard**  : http://localhost:3000/professor/dashboard.html

---

## ⚙️ MetaMask — Réseau Hardhat Local

| Champ | Valeur |
|---|---|
| RPC URL | http://127.0.0.1:8545 |
| Chain ID | 31337 |
| Symbole | ETH |

Compte étudiant test (clé privée) :
```
0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a
```

---

## 📡 Endpoints API

| Méthode | Route | Description |
|---|---|---|
| GET  | /api/health | Sanity check |
| POST | /api/announcement | Publier une annonce |
| GET  | /api/announcements?group=MF1 | Lister les annonces |
| POST | /api/acknowledge/:id | Acquitter (EIP-191) |
| GET  | /api/acknowledgments/:id | Qui a acquitté |
| GET  | /api/verify/:id?content=... | Vérifier hash annonce |
| POST | /api/document | Enregistrer un document |
| GET  | /api/documents?group=MF1 | Lister les documents |
| POST | /api/verify-document | Vérifier hash document |
| POST | /api/chat | Question RAG |

---

## 🧪 Tests contrats

Scénarios couverts :
- publier en tant que professeur ✅
- publier en tant qu'étudiant ❌ (rejeté)
- vérifier hash correct ✅
- vérifier hash altéré ❌
- acquitter une annonce ✅
- double acquittement ❌ (rejeté)
- enregistrer document ✅
- enregistrer document en doublon ❌ (rejeté)
- verifyDocument hash correct ✅ / altéré ❌

---

## 🏗 Architecture

```
academic-assistant/
├── contracts/                    ← 4 smart contracts Solidity
│   ├── RoleManager.sol           ← assignRole/assignGroup/getRole/getGroup
│   ├── AnnouncementLog.sol       ← publish/verify + PROFESSOR_ROLE
│   ├── AcknowledgmentLog.sol     ← acknowledge/hasAcknowledged
│   └── DocumentRegistry.sol     ← register/verifyDocument
├── test/contracts.test.ts        ← Tests Hardhat + viem
├── hardhat.config.js
├── scripts/api_test.js           ← 16 smoke tests
├── backend/src/
│   ├── server.ts
│   ├── blockchain.ts
│   ├── vectorStore.ts            ← RAG TF-IDF local
│   └── routes/
│       ├── announcements.ts      ← + indexation RAG + acknowledgments
│       ├── documents.ts          ← + PDF extraction + verify-document
│       └── chat.ts               ← + filtrage par groupe
└── frontend/
    ├── professor/
    │   ├── index.html            ← annonces + docs + suivi accusés
    │   └── dashboard.html        ← tableau de bord Chart.js
    └── student/
        └── index.html            ← annonces + docs + vérificateur + chat
```
