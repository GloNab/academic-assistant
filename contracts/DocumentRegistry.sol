// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title DocumentRegistry
 * @notice Enregistre les hash SHA-256 de fichiers on-chain (hash pointer — Module 2)
 */
contract DocumentRegistry is AccessControl {
    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");

    struct Document {
        uint256 id;
        bytes32 fileHash;
        string  filename;
        string  targetGroup;
        address uploader;
        uint256 timestamp;
    }

    uint256 public documentCount;
    mapping(uint256 => Document) private _documents;
    mapping(bytes32 => uint256)  private _hashToId;

    event DocumentRegistered(
        uint256 indexed id,
        bytes32 indexed fileHash,
        string  filename,
        string  targetGroup,
        address indexed uploader,
        uint256 timestamp
    );

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    function register(
        bytes32 fileHash,
        string calldata filename,
        string calldata targetGroup
    ) external onlyRole(PROFESSOR_ROLE) returns (uint256) {
        require(_hashToId[fileHash] == 0, "DocumentRegistry: hash already registered");
        uint256 id = ++documentCount;
        _documents[id] = Document({
            id: id, fileHash: fileHash, filename: filename,
            targetGroup: targetGroup, uploader: msg.sender, timestamp: block.timestamp
        });
        _hashToId[fileHash] = id;
        emit DocumentRegistered(id, fileHash, filename, targetGroup, msg.sender, block.timestamp);
        return id;
    }

    function getDocument(uint256 id) external view returns (Document memory) {
        require(id > 0 && id <= documentCount, "DocumentRegistry: invalid id");
        return _documents[id];
    }

    function getIdByHash(bytes32 fileHash) external view returns (uint256) {
        return _hashToId[fileHash];
    }

    /** @notice Vérifie qu'un hash correspond à un document enregistré (concept hash pointer M2) */
    function verifyDocument(bytes32 fileHash) external view returns (bool exists, uint256 id, string memory filename) {
        id = _hashToId[fileHash];
        if (id == 0) return (false, 0, "");
        Document memory doc = _documents[id];
        return (true, id, doc.filename);
    }
}
