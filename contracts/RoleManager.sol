// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title RoleManager
 * @notice Gère les rôles PROFESSOR/STUDENT et les groupes via OpenZeppelin AccessControl
 */
contract RoleManager is AccessControl {
    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");
    bytes32 public constant STUDENT_ROLE   = keccak256("STUDENT_ROLE");

    // wallet => groupe (ex: "MF1", "GI2")
    mapping(address => string) private _groups;
    // wallet => role label lisible
    mapping(address => string) private _roleLabels;

    event RoleAssigned(address indexed account, string role);
    event GroupAssigned(address indexed account, string group);

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _roleLabels[admin] = "ADMIN";
    }

    // ── Gestion des rôles ──────────────────────────────────────

    function assignRole(address account, string calldata role) external onlyRole(DEFAULT_ADMIN_ROLE) {
        bytes32 roleBytes = keccak256(bytes(role));
        _grantRole(roleBytes, account);
        _roleLabels[account] = role;
        emit RoleAssigned(account, role);
    }

    function assignGroup(address account, string calldata group) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _groups[account] = group;
        emit GroupAssigned(account, group);
    }

    function grantProfessor(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(PROFESSOR_ROLE, account);
        _roleLabels[account] = "PROFESSOR";
        emit RoleAssigned(account, "PROFESSOR");
    }

    function grantStudent(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(STUDENT_ROLE, account);
        _roleLabels[account] = "STUDENT";
        emit RoleAssigned(account, "STUDENT");
    }

    // ── Lecture ───────────────────────────────────────────────

    function getRole(address account) external view returns (string memory) {
        if (hasRole(DEFAULT_ADMIN_ROLE, account)) return "ADMIN";
        if (hasRole(PROFESSOR_ROLE, account))     return "PROFESSOR";
        if (hasRole(STUDENT_ROLE, account))       return "STUDENT";
        return "NONE";
    }

    function getGroup(address account) external view returns (string memory) {
        return _groups[account];
    }

    function isProfessor(address account) external view returns (bool) {
        return hasRole(PROFESSOR_ROLE, account);
    }

    function isStudent(address account) external view returns (bool) {
        return hasRole(STUDENT_ROLE, account);
    }
}
