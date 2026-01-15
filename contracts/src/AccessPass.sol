// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "openzeppelin-contracts/token/ERC721/ERC721.sol";
import {Ownable} from "openzeppelin-contracts/access/Ownable.sol";

/**
 * @title AccessPass
 * @notice ERC721 token that grants access to the Web3 Notes application
 * @dev Each wallet can mint maximum 1 token
 */
contract AccessPass is ERC721, Ownable {
    uint256 private _nextTokenId = 1;
    mapping(address => bool) private _hasMinted;
    
    event AccessPassMinted(address indexed to, uint256 indexed tokenId);

    constructor(address initialOwner) ERC721("Access Pass", "APASS") Ownable(initialOwner) {}

    /**
     * @notice Mint an Access Pass token
     * @dev Can only mint once per wallet
     */
    function mint() external {
        require(!_hasMinted[msg.sender], "AccessPass: already minted");
        
        uint256 tokenId = _nextTokenId++;
        _hasMinted[msg.sender] = true;
        
        _safeMint(msg.sender, tokenId);
        emit AccessPassMinted(msg.sender, tokenId);
    }

    /**
     * @notice Check if an address has minted
     */
    function hasMinted(address account) external view returns (bool) {
        return _hasMinted[account];
    }

    /**
     * @notice Get the token URI for a given token ID
     * @dev Returns a simple JSON metadata URI
     */
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return "https://web3-notes.app/api/metadata/access-pass.json";
    }

    /**
     * @notice Get the total number of tokens minted
     */
    function totalSupply() external view returns (uint256) {
        return _nextTokenId - 1;
    }
}



