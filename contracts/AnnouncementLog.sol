// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title AnnouncementLog
 * @notice Stores announcement hashes on-chain, restricted to PROFESSOR_ROLE
 */
contract AnnouncementLog is AccessControl {
    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");

    struct Announcement {
        uint256 id;
        bytes32 contentHash;
        string  category;
        string  targetGroup;
        address author;
        uint256 timestamp;
    }

    uint256 public announcementCount;
    mapping(uint256 => Announcement) private _announcements;

    event AnnouncementPublished(
        uint256 indexed id,
        bytes32 indexed contentHash,
        string  category,
        string  targetGroup,
        address indexed author,
        uint256 timestamp
    );

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /**
     * @notice Publish a new announcement (PROFESSOR_ROLE only)
     */
    function publish(
        bytes32 contentHash,
        string calldata category,
        string calldata targetGroup
    ) external onlyRole(PROFESSOR_ROLE) returns (uint256) {
        uint256 id = ++announcementCount;
        _announcements[id] = Announcement({
            id:          id,
            contentHash: contentHash,
            category:    category,
            targetGroup: targetGroup,
            author:      msg.sender,
            timestamp:   block.timestamp
        });
        emit AnnouncementPublished(id, contentHash, category, targetGroup, msg.sender, block.timestamp);
        return id;
    }

    /**
     * @notice Retrieve an announcement by ID
     */
    function getAnnouncement(uint256 id) external view returns (Announcement memory) {
        require(id > 0 && id <= announcementCount, "AnnouncementLog: invalid id");
        return _announcements[id];
    }

    /**
     * @notice Verify that a given hash matches the stored hash for an announcement
     */
    function verify(uint256 id, bytes32 hash) external view returns (bool) {
        require(id > 0 && id <= announcementCount, "AnnouncementLog: invalid id");
        return _announcements[id].contentHash == hash;
    }
}
