import {
  createPublicClient,
  createWalletClient,
  http,
  keccak256,
  toBytes,
  type Address,
  type Hash,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hardhat } from "viem/chains";
import { readFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── ABIs (format JSON natif — évite les problèmes de parsing abitype) ─────────

export const ROLE_MANAGER_ABI = [
  { name: "grantProfessor",    type: "function", stateMutability: "nonpayable", inputs: [{ name: "account", type: "address" }], outputs: [] },
  { name: "grantStudent",      type: "function", stateMutability: "nonpayable", inputs: [{ name: "account", type: "address" }], outputs: [] },
  { name: "assignRole",        type: "function", stateMutability: "nonpayable", inputs: [{ name: "account", type: "address" }, { name: "role", type: "string" }], outputs: [] },
  { name: "assignGroup",       type: "function", stateMutability: "nonpayable", inputs: [{ name: "account", type: "address" }, { name: "group", type: "string" }], outputs: [] },
  { name: "getRole",           type: "function", stateMutability: "view",       inputs: [{ name: "account", type: "address" }], outputs: [{ name: "", type: "string" }] },
  { name: "getGroup",          type: "function", stateMutability: "view",       inputs: [{ name: "account", type: "address" }], outputs: [{ name: "", type: "string" }] },
  { name: "isProfessor",       type: "function", stateMutability: "view",       inputs: [{ name: "account", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "isStudent",         type: "function", stateMutability: "view",       inputs: [{ name: "account", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "hasRole",           type: "function", stateMutability: "view",       inputs: [{ name: "role", type: "bytes32" }, { name: "account", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "DEFAULT_ADMIN_ROLE",type: "function", stateMutability: "view",       inputs: [], outputs: [{ name: "", type: "bytes32" }] },
] as const;

export const ANNOUNCEMENT_LOG_ABI = [
  {
    name: "publish",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "contentHash", type: "bytes32" },
      { name: "category",    type: "string"  },
      { name: "targetGroup", type: "string"  },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "getAnnouncement",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "id",          type: "uint256" },
          { name: "contentHash", type: "bytes32" },
          { name: "category",    type: "string"  },
          { name: "targetGroup", type: "string"  },
          { name: "author",      type: "address" },
          { name: "timestamp",   type: "uint256" },
        ],
      },
    ],
  },
  {
    name: "verify",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "id",   type: "uint256" },
      { name: "hash", type: "bytes32" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "announcementCount",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "grantRole",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "role",    type: "bytes32" },
      { name: "account", type: "address" },
    ],
    outputs: [],
  },
] as const;

export const ACKNOWLEDGMENT_LOG_ABI = [
  {
    name: "acknowledge",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "announcementId", type: "uint256" }],
    outputs: [],
  },
  {
    name: "hasAcknowledged",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "announcementId", type: "uint256" },
      { name: "student",        type: "address" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "getAcknowledgers",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "announcementId", type: "uint256" }],
    outputs: [{ name: "", type: "address[]" }],
  },
] as const;

export const DOCUMENT_REGISTRY_ABI = [
  {
    name: "register",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "fileHash",    type: "bytes32" },
      { name: "filename",    type: "string"  },
      { name: "targetGroup", type: "string"  },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "getDocument",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "id",          type: "uint256" },
          { name: "fileHash",    type: "bytes32" },
          { name: "filename",    type: "string"  },
          { name: "targetGroup", type: "string"  },
          { name: "uploader",    type: "address" },
          { name: "timestamp",   type: "uint256" },
        ],
      },
    ],
  },
  {
    name: "documentCount",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "grantRole",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "role",    type: "bytes32" },
      { name: "account", type: "address" },
    ],
    outputs: [],
  },
  {
    name: "verifyDocument",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "fileHash", type: "bytes32" }],
    outputs: [
      { name: "exists",   type: "bool"    },
      { name: "id",       type: "uint256" },
      { name: "filename", type: "string"  },
    ],
  },
] as const;

// ── Comptes Hardhat déterministes ────────────────────────────────────────────

export const HARDHAT_PRIVATE_KEYS: `0x${string}`[] = [
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
  "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
  "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
  "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
  "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a",
];

export const HARDHAT_ADDRESSES: Address[] = HARDHAT_PRIVATE_KEYS.map(
  (pk) => privateKeyToAccount(pk).address
);

// ── Types ─────────────────────────────────────────────────────────────────────

export type WalletClient = ReturnType<typeof createWalletClient>;
export type PublicClient = ReturnType<typeof createPublicClient>;

export type BlockchainState = {
  roleManagerAddress:       Address;
  announcementLogAddress:   Address;
  acknowledgmentLogAddress: Address;
  documentRegistryAddress:  Address;
  publicClient:  PublicClient;
  walletClients: WalletClient[];
};

let state: BlockchainState | null = null;

// ── Helpers ───────────────────────────────────────────────────────────────────

function loadArtifact(name: string): { abi: unknown; bytecode: `0x${string}` } {
  const candidates = [
    resolve(__dirname, `../../artifacts/contracts/${name}.sol/${name}.json`),
    resolve(__dirname, `../../../artifacts/contracts/${name}.sol/${name}.json`),
    resolve(process.cwd(), `../artifacts/contracts/${name}.sol/${name}.json`),
    resolve(process.cwd(), `artifacts/contracts/${name}.sol/${name}.json`),
  ];
  for (const p of candidates) {
    if (existsSync(p)) {
      const art = JSON.parse(readFileSync(p, "utf-8")) as {
        abi: unknown;
        bytecode: `0x${string}`;
      };
      return { abi: art.abi, bytecode: art.bytecode };
    }
  }
  throw new Error(
    `Artifact introuvable pour ${name}.\nLancez "npx hardhat compile" à la racine.\nCandidats :\n${candidates.join("\n")}`
  );
}

async function deployContract(
  wallet: WalletClient,
  client: PublicClient,
  abi: unknown,
  bytecode: `0x${string}`,
  args: unknown[] = []
): Promise<Address> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hash = await (wallet as any).deployContract({ abi, bytecode, args });
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (!receipt.contractAddress)
    throw new Error("Déploiement échoué : pas d'adresse contrat");
  return receipt.contractAddress;
}

// ── initBlockchain ─────────────────────────────────────────────────────────────

export async function initBlockchain(): Promise<BlockchainState> {
  if (state) return state;

  console.log("🔗  Connexion au nœud Hardhat (http://127.0.0.1:8545)…");

  const transport    = http("http://127.0.0.1:8545");
  const publicClient = createPublicClient({ chain: hardhat, transport });
  const walletClients: WalletClient[] = HARDHAT_PRIVATE_KEYS.map((pk) =>
    createWalletClient({
      account: privateKeyToAccount(pk),
      chain: hardhat,
      transport,
    })
  );
  const deployer = walletClients[0];

  const rmArt  = loadArtifact("RoleManager");
  const alArt  = loadArtifact("AnnouncementLog");
  const ackArt = loadArtifact("AcknowledgmentLog");
  const drArt  = loadArtifact("DocumentRegistry");

  const admin = HARDHAT_ADDRESSES[0];

  console.log("📦  Déploiement RoleManager…");
  const roleManagerAddress = await deployContract(
    deployer, publicClient, rmArt.abi, rmArt.bytecode, [admin]
  );

  console.log("📦  Déploiement AnnouncementLog…");
  const announcementLogAddress = await deployContract(
    deployer, publicClient, alArt.abi, alArt.bytecode, [admin]
  );

  console.log("📦  Déploiement AcknowledgmentLog…");
  const acknowledgmentLogAddress = await deployContract(
    deployer, publicClient, ackArt.abi, ackArt.bytecode, []
  );

  console.log("📦  Déploiement DocumentRegistry…");
  const documentRegistryAddress = await deployContract(
    deployer, publicClient, drArt.abi, drArt.bytecode, [admin]
  );

  // Accorder PROFESSOR_ROLE aux comptes #1 et #2
  const PROFESSOR_ROLE = keccak256(toBytes("PROFESSOR_ROLE")) as Hash;
  for (const contractAddr of [announcementLogAddress, documentRegistryAddress]) {
    for (const profAddr of [HARDHAT_ADDRESSES[1], HARDHAT_ADDRESSES[2]]) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const h = await (deployer as any).writeContract({
        address: contractAddr,
        abi: ANNOUNCEMENT_LOG_ABI,
        functionName: "grantRole",
        args: [PROFESSOR_ROLE, profAddr],
        chain: hardhat,
      });
      await publicClient.waitForTransactionReceipt({ hash: h });
    }
  }

  console.log(`\n✅  RoleManager       → ${roleManagerAddress}`);
  console.log(`✅  AnnouncementLog   → ${announcementLogAddress}`);
  console.log(`✅  AcknowledgmentLog → ${acknowledgmentLogAddress}`);
  console.log(`✅  DocumentRegistry  → ${documentRegistryAddress}`);
  console.log(`✅  PROFESSOR_ROLE accordé aux comptes #1 et #2\n`);

  state = {
    roleManagerAddress,
    announcementLogAddress,
    acknowledgmentLogAddress,
    documentRegistryAddress,
    publicClient,
    walletClients,
  };
  return state;
}

export function getState(): BlockchainState {
  if (!state)
    throw new Error("Blockchain non initialisée. Appelez initBlockchain() d'abord.");
  return state;
}
