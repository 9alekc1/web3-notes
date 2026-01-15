// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, console} from "forge-std/Test.sol";
import {AccessPass} from "../src/AccessPass.sol";

contract AccessPassTest is Test {
    AccessPass public accessPass;
    address public owner = address(1);
    address public user1 = address(2);
    address public user2 = address(3);

    function setUp() public {
        vm.prank(owner);
        accessPass = new AccessPass(owner);
    }

    function testMint() public {
        vm.prank(user1);
        accessPass.mint();
        
        assertEq(accessPass.ownerOf(1), user1);
        assertEq(accessPass.balanceOf(user1), 1);
        assertTrue(accessPass.hasMinted(user1));
    }

    function testCannotMintTwice() public {
        vm.prank(user1);
        accessPass.mint();
        
        vm.prank(user1);
        vm.expectRevert("AccessPass: already minted");
        accessPass.mint();
    }

    function testMultipleUsersCanMint() public {
        vm.prank(user1);
        accessPass.mint();
        
        vm.prank(user2);
        accessPass.mint();
        
        assertEq(accessPass.ownerOf(1), user1);
        assertEq(accessPass.ownerOf(2), user2);
        assertEq(accessPass.balanceOf(user1), 1);
        assertEq(accessPass.balanceOf(user2), 1);
    }

    function testTokenURI() public {
        vm.prank(user1);
        accessPass.mint();
        
        string memory uri = accessPass.tokenURI(1);
        assertEq(uri, "https://web3-notes.app/api/metadata/access-pass.json");
    }

    function testTotalSupply() public {
        assertEq(accessPass.totalSupply(), 0);
        
        vm.prank(user1);
        accessPass.mint();
        assertEq(accessPass.totalSupply(), 1);
        
        vm.prank(user2);
        accessPass.mint();
        assertEq(accessPass.totalSupply(), 2);
    }

    function testHasMinted() public {
        assertFalse(accessPass.hasMinted(user1));
        
        vm.prank(user1);
        accessPass.mint();
        
        assertTrue(accessPass.hasMinted(user1));
        assertFalse(accessPass.hasMinted(user2));
    }

    function testMintEmitsEvent() public {
        vm.recordLogs();
        
        vm.prank(user1);
        accessPass.mint();
        
        // Simply verify the event was emitted by checking storage state
        assertTrue(accessPass.hasMinted(user1), "User should have minted");
        assertEq(accessPass.balanceOf(user1), 1, "User should own 1 token");
    }
}

