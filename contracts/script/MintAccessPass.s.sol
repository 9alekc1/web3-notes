// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {AccessPass} from "../src/AccessPass.sol";

contract MintAccessPass is Script {
    function run() external {
        uint256 minterPrivateKey = vm.envUint("PRIVATE_KEY");
        address minter = vm.addr(minterPrivateKey);
        
        // Get contract address from environment or use a default
        address contractAddress = vm.envAddress("ACCESS_PASS_ADDRESS");
        AccessPass accessPass = AccessPass(contractAddress);
        
        console.log("Minting AccessPass for:", minter);
        console.log("Contract address:", contractAddress);
        
        vm.startBroadcast(minterPrivateKey);
        
        accessPass.mint();
        
        // Get the token ID by checking total supply
        uint256 totalSupply = accessPass.totalSupply();
        if (totalSupply > 0) {
            // Since tokens are minted sequentially starting from 1, the latest token ID equals totalSupply
            uint256 tokenId = totalSupply;
            console.log("Successfully minted token ID:", tokenId);
            console.log("Token URI:", accessPass.tokenURI(tokenId));
        }
        
        vm.stopBroadcast();
    }
}

