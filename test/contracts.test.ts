/**
 * Tests des smart contracts — Academic Assistant
 * Utilise viem + Hardhat (patterns Module 11)
 * Scénarios : publish/verify/acknowledge + contrôle d'accès + cas limites
 */
import { expect } from "chai";
import hre from "hardhat";
import { parseAbi, keccak256, toBytes, type Address, type Hash } from "viem";

// ── Helpers ───────────────────────────────────────────────────────────────────

function toBytes32(text: string): `0x${string}` {
  const enc = new TextEncoder().encode(text);
  const padded = new Uint8Array(32);
  padded.set(enc.slice(0, 32));
  return ("0x" + Buffer.from(padded).toString("hex")) as `0x${string}`;
}

const PROFESSOR_ROLE = keccak256(toBytes("PROFESSOR_ROLE")) as Hash;
const STUDENT_ROLE   = keccak256(toBytes("STUDENT_ROLE"))   as Hash;

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("RoleManager", function () {
  async function deploy() {
    const [admin, professor, student] = await hre.viem.getWalletClients();
    const contract = await hre.viem.deployContract("RoleManager", [admin.account.address]);
    return { contract, admin, professor, student };
  }

  it("assignRole() — admin peut accorder PROFESSOR_ROLE", async function () {
    const { contract, admin, professor } = await deploy();
    await contract.write.grantProfessor([professor.account.address], { account: admin.account });
    const role = await contract.read.getRole([professor.account.address]);
    expect(role).to.equal("PROFESSOR");
  });

  it("assignGroup() — admin peut assigner un groupe", async function () {
    const { contract, admin, student } = await deploy();
    await contract.write.assignGroup([student.account.address, "MF1"], { account: admin.account });
    const group = await contract.read.getGroup([student.account.address]);
    expect(group).to.equal("MF1");
  });

  it("getRole() — retourne NONE pour adresse inconnue", async function () {
    const { contract, student } = await deploy();
    const role = await contract.read.getRole([student.account.address]);
    expect(role).to.equal("NONE");
  });

  it("assignRole() — non-admin ne peut pas accorder de rôle", async function () {
    const { contract, professor, student } = await deploy();
    await expect(
      contract.write.grantProfessor([student.account.address], { account: professor.account })
    ).to.be.rejected;
  });
});

describe("AnnouncementLog", function () {
  async function deploy() {
    const [admin, professor, stranger] = await hre.viem.getWalletClients();
    const contract = await hre.viem.deployContract("AnnouncementLog", [admin.account.address]);
    // Accorder PROFESSOR_ROLE au professeur
    await contract.write.grantRole([PROFESSOR_ROLE, professor.account.address], { account: admin.account });
    return { contract, admin, professor, stranger };
  }

  it("publish() — professeur peut publier une annonce ✅", async function () {
    const { contract, professor } = await deploy();
    const hash = toBytes32("Exam vendredi 10h");
    await contract.write.publish([hash, "Exam", "MF1"], { account: professor.account });
    const count = await contract.read.announcementCount();
    expect(Number(count)).to.equal(1);
  });

  it("publish() — compte sans PROFESSOR_ROLE ne peut pas publier ❌", async function () {
    const { contract, stranger } = await deploy();
    const hash = toBytes32("Tentative frauduleuse");
    await expect(
      contract.write.publish([hash, "Info", "MF1"], { account: stranger.account })
    ).to.be.rejected;
  });

  it("verify() — hash correct retourne true ✅", async function () {
    const { contract, professor } = await deploy();
    const hash = toBytes32("Exam vendredi 10h");
    await contract.write.publish([hash, "Exam", "MF1"], { account: professor.account });
    const ok = await contract.read.verify([1n, hash]);
    expect(ok).to.equal(true);
  });

  it("verify() — hash altéré retourne false ❌", async function () {
    const { contract, professor } = await deploy();
    const hash    = toBytes32("Exam vendredi 10h");
    const badHash = toBytes32("Exam samedi 10h");
    await contract.write.publish([hash, "Exam", "MF1"], { account: professor.account });
    const ok = await contract.read.verify([1n, badHash]);
    expect(ok).to.equal(false);
  });

  it("getAnnouncement() — retourne les données correctes", async function () {
    const { contract, professor } = await deploy();
    const hash = toBytes32("TD annulé");
    await contract.write.publish([hash, "Cours", "GI2"], { account: professor.account });
    const ann = await contract.read.getAnnouncement([1n]);
    expect(ann.category).to.equal("Cours");
    expect(ann.targetGroup).to.equal("GI2");
    expect(ann.contentHash).to.equal(hash);
  });
});

describe("AcknowledgmentLog", function () {
  async function deploy() {
    const [admin, student1, student2] = await hre.viem.getWalletClients();
    const contract = await hre.viem.deployContract("AcknowledgmentLog", []);
    return { contract, admin, student1, student2 };
  }

  it("acknowledge() — étudiant peut acquitter une annonce ✅", async function () {
    const { contract, student1 } = await deploy();
    await contract.write.acknowledge([1n], { account: student1.account });
    const acked = await contract.read.hasAcknowledged([1n, student1.account.address]);
    expect(acked).to.equal(true);
  });

  it("acknowledge() — double acquittement rejeté ❌", async function () {
    const { contract, student1 } = await deploy();
    await contract.write.acknowledge([1n], { account: student1.account });
    await expect(
      contract.write.acknowledge([1n], { account: student1.account })
    ).to.be.rejected;
  });

  it("hasAcknowledged() — retourne false pour étudiant n'ayant pas acquitté", async function () {
    const { contract, student2 } = await deploy();
    const acked = await contract.read.hasAcknowledged([1n, student2.account.address]);
    expect(acked).to.equal(false);
  });

  it("getAcknowledgers() — retourne la liste des étudiants ayant acquitté", async function () {
    const { contract, student1, student2 } = await deploy();
    await contract.write.acknowledge([1n], { account: student1.account });
    await contract.write.acknowledge([1n], { account: student2.account });
    const list = await contract.read.getAcknowledgers([1n]);
    expect(list).to.have.length(2);
  });
});

describe("DocumentRegistry", function () {
  async function deploy() {
    const [admin, professor, stranger] = await hre.viem.getWalletClients();
    const contract = await hre.viem.deployContract("DocumentRegistry", [admin.account.address]);
    await contract.write.grantRole([PROFESSOR_ROLE, professor.account.address], { account: admin.account });
    return { contract, admin, professor, stranger };
  }

  const fakeHash = ("0x" + "ab".repeat(32)) as `0x${string}`;
  const altHash  = ("0x" + "cd".repeat(32)) as `0x${string}`;

  it("register() — professeur peut enregistrer un document ✅", async function () {
    const { contract, professor } = await deploy();
    await contract.write.register([fakeHash, "cours.pdf", "MF1"], { account: professor.account });
    const count = await contract.read.documentCount();
    expect(Number(count)).to.equal(1);
  });

  it("register() — non-professeur ne peut pas enregistrer ❌", async function () {
    const { contract, stranger } = await deploy();
    await expect(
      contract.write.register([fakeHash, "hack.pdf", "MF1"], { account: stranger.account })
    ).to.be.rejected;
  });

  it("verifyDocument() — hash correct retourne exists=true ✅", async function () {
    const { contract, professor } = await deploy();
    await contract.write.register([fakeHash, "cours.pdf", "MF1"], { account: professor.account });
    const [exists, id, filename] = await contract.read.verifyDocument([fakeHash]);
    expect(exists).to.equal(true);
    expect(Number(id)).to.equal(1);
    expect(filename).to.equal("cours.pdf");
  });

  it("verifyDocument() — hash altéré retourne exists=false ❌", async function () {
    const { contract, professor } = await deploy();
    await contract.write.register([fakeHash, "cours.pdf", "MF1"], { account: professor.account });
    const [exists] = await contract.read.verifyDocument([altHash]);
    expect(exists).to.equal(false);
  });

  it("register() — double enregistrement même hash rejeté ❌", async function () {
    const { contract, professor } = await deploy();
    await contract.write.register([fakeHash, "cours.pdf", "MF1"], { account: professor.account });
    await expect(
      contract.write.register([fakeHash, "copie.pdf", "MF1"], { account: professor.account })
    ).to.be.rejected;
  });
});
