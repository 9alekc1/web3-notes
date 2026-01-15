// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {Subscription} from "../src/Subscription.sol";

contract DeploySubscription is Script {
    function run() external returns (Subscription) {
        // Reads from contracts/.env (loaded by Forge)
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        uint256 pricePerPeriod = vm.envUint("SUBSCRIPTION_PRICE_WEI");
        address owner = vm.envAddress("SUBSCRIPTION_OWNER");

        console.log("Deploying Subscription with deployer:", deployer);
        console.log("Subscription owner:", owner);
        console.log("Subscription price (wei):", pricePerPeriod);

        vm.startBroadcast(deployerPrivateKey);

        Subscription subscription = new Subscription(owner, pricePerPeriod);

        console.log("Subscription deployed at:", address(subscription));

        vm.stopBroadcast();

        return subscription;
    }
}
