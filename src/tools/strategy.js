const strategyMap = {
  // usdt0
  100: {
    strategyInfo:
      "The vault supplies users’ USDT0 to AAVE to accrue interest. In addition to supply yield, it converts reward tokens into USDT0 and compounds them back into the position. All transaction costs associated with these operations are shared across the vault’s participants.",
  },
  // usde
  101: {
    strategyInfo:
      "The vault supplies users’ USDe to AAVE to accrue interest. In addition to supply yield, it converts reward tokens into USDe and compounds them back into the position. All transaction costs associated with these operations are shared across the vault’s participants.",
  },
  // USDai
  102: {
    strategyInfo:
      "The vault supplies xUSD to Euler to generate additional USDai yield. The rewards earned are continuously reinvested back into the Euler position, enabling compounding. All transaction costs associated with this process are shared proportionally among all vault participants.",
  },
  // weth
  103: {
    strategyInfo:
      "The vault supplies users’ WETH to AAVE to accrue interest. In addition to supply yield, it converts reward tokens into WETH and compounds them back into the position. All transaction costs associated with these operations are shared across the vault’s participants.",
  },
};

export default strategyMap;
