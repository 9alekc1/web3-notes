import { createConfig, http } from "wagmi";
import { sepolia } from "wagmi/chains";

export function getConfig() {
  return createConfig({
    chains: [sepolia],
    transports: {
      [sepolia.id]: http(),
    },
  });
}
