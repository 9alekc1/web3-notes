// Contract configuration - update ADDRESS to match deployment
export const CONTRACT_ADDRESS = "0x770b6e7e755597368325203CA96ebd6AA15d7713" as const;
export const SUBSCRIPTION_ADDRESS = "0x2ECeffA4b6faBbcb05aEC4df0a0A63cDBA302151" as const;

// Sepolia chain constants
export const SEPOLIA = {
  id: 11155111,
  name: "Sepolia",
  network: "sepolia",
};

// Chain to display name mapping
export const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum",
  11155111: "Sepolia",
};
