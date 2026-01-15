// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Subscription} from "../src/Subscription.sol";

contract SubscriptionTest is Test {
    Subscription public subscription;
    address public owner = address(1);
    address public user = address(2);
    uint256 public price = 0.01 ether;

    function setUp() public {
        vm.prank(owner);
        subscription = new Subscription(owner, price);
        vm.deal(user, 10 ether);
    }

    function testFirstSubscribeSetsPaidUntil() public {
        vm.warp(1_000);
        vm.prank(user);
        subscription.subscribe{value: price}();

        uint256 expected = 1_000 + subscription.PERIOD();
        assertEq(subscription.paidUntil(user), expected);
    }

    function testRenewBeforeExpiryExtendsFromPaidUntil() public {
        vm.warp(1_000);
        vm.prank(user);
        subscription.subscribe{value: price}();

        uint256 first = subscription.paidUntil(user);
        vm.warp(1_000 + 1 days);

        vm.prank(user);
        subscription.subscribe{value: price}();

        assertEq(subscription.paidUntil(user), first + subscription.PERIOD());
    }

    function testRenewAfterExpiryExtendsFromNow() public {
        vm.warp(1_000);
        vm.prank(user);
        subscription.subscribe{value: price}();

        uint256 first = subscription.paidUntil(user);
        vm.warp(first + 1 days);

        vm.prank(user);
        subscription.subscribe{value: price}();

        uint256 expected = (first + 1 days) + subscription.PERIOD();
        assertEq(subscription.paidUntil(user), expected);
    }

    function testWrongPaymentReverts() public {
        vm.prank(user);
        vm.expectRevert("Subscription: wrong price");
        subscription.subscribe{value: 0}();
    }
}
