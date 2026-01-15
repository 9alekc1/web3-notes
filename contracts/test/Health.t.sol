// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, console} from "forge-std/Test.sol";
import {Health} from "../src/Health.sol";

contract HealthTest is Test {
    Health public health;

    function setUp() public {
        health = new Health();
    }

    function testCheck() public {
        string memory result = health.check();
        assertEq(result, "ok");
    }
}


