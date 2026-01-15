// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "openzeppelin-contracts/access/Ownable.sol";

/**
 * @title Subscription
 * @notice Simple paid subscription registry for Web3 Notes
 */
contract Subscription is Ownable {
    uint256 public constant PERIOD = 30 days;
    uint256 public pricePerPeriod;
    mapping(address => uint256) public paidUntil;

    event Subscribed(address indexed user, uint256 paidUntil, uint256 amount);

    constructor(address initialOwner, uint256 initialPrice) Ownable(initialOwner) {
        pricePerPeriod = initialPrice;
    }

    function subscribe() external payable {
        require(msg.value == pricePerPeriod, "Subscription: wrong price");
        uint256 current = paidUntil[msg.sender];
        uint256 base = current > block.timestamp ? current : block.timestamp;
        uint256 newPaidUntil = base + PERIOD;
        paidUntil[msg.sender] = newPaidUntil;
        emit Subscribed(msg.sender, newPaidUntil, msg.value);
    }

    function setPrice(uint256 newPrice) external onlyOwner {
        pricePerPeriod = newPrice;
    }

    function withdraw(address payable to) external onlyOwner {
        require(to != address(0), "Subscription: invalid to");
        to.transfer(address(this).balance);
    }
}
