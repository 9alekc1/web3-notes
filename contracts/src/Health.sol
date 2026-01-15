// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title Health
 * @notice Simple contract to verify the contracts are working
 */
contract Health {
    function check() external pure returns (string memory) {
        return "ok";
    }
}


