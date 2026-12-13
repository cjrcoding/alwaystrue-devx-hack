export const demeterUrl = (network: "preprod" | "preview" | "mainnet", apiKey: string) =>
  `https://${apiKey}.cardano-${network}.blockfrost-m1.demeter.run/api/v0`;
