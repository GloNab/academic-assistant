// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title AcknowledgmentLog
 * @notice Allows students to acknowledge announcements on-chain
 */
contract AcknowledgmentLog {
    struct Acknowledgment {
        address student;
        uint256 announcementId;
        uint256 timestamp;
    }

    // announcementId => student => acknowledged
    mapping(uint256 => mapping(address => bool)) private _acknowledged;
    // announcementId => list of students
    mapping(uint256 => address[]) private _acknowledgers;

    uint256 public acknowledgmentCount;

    event AnnouncementAcknowledged(
        uint256 indexed announcementId,
        address indexed student,
        uint256 timestamp
    );

    /**
     * @notice Acknowledge an announcement. Each student can only acknowledge once per announcement.
     */
    function acknowledge(uint256 announcementId) external {
        require(!_acknowledged[announcementId][msg.sender], "AcknowledgmentLog: already acknowledged");
        _acknowledged[announcementId][msg.sender] = true;
        _acknowledgers[announcementId].push(msg.sender);
        acknowledgmentCount++;
        emit AnnouncementAcknowledged(announcementId, msg.sender, block.timestamp);
    }

    function hasAcknowledged(uint256 announcementId, address student) external view returns (bool) {
        return _acknowledged[announcementId][student];
    }

    function getAcknowledgers(uint256 announcementId) external view returns (address[] memory) {
        return _acknowledgers[announcementId];
    }
}
