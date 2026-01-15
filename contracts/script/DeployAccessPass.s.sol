// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {AccessPass} from "../src/AccessPass.sol";

contract DeployAccessPass is Script {
    function run() external returns (AccessPass) {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        
        console.log("Deploying AccessPass with deployer:", deployer);
        
        vm.startBroadcast(deployerPrivateKey);
        
        AccessPass accessPass = new AccessPass(deployer);
        
        console.log("AccessPass deployed at:", address(accessPass));
        
        vm.stopBroadcast();
        
        return accessPass;
    }
}



