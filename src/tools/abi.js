export const ERC20_ABI = [
  "function name() view returns (string)",
  "function approve(address _spender, uint256 _value) returns (bool)",
  "function totalSupply() view returns (uint256)",
  "function transferFrom(address _from, address _to, uint256 _value) returns (bool)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address _owner) view returns (uint256 balance)",
  "function symbol() view returns (string)",
  "function transfer(address _to, uint256 _value) returns (bool)",
  "function allowance(address _owner, address _spender) view returns (uint256)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
];

export const LP_ABI = [
  ...ERC20_ABI,
  "function token0() external view returns (address)",
  "function token1() external view returns (address)",
  "function getReserves() view returns (uint112 _reserve0, uint112 _reserve1)",
  "function slot0() external view returns (uint160 sqrtPriceX96,int24 tick,uint16 observationIndex,uint16 observationCardinality,uint16 observationCardinalityNext,uint8 feeProtocol,bool unlocked)",
];

export const FARM_ABI = [
  "function deposit(uint256 poolId, uint256 amount) payable",
  "function withdraw(uint256 poolId, uint256 amount) payable",
  "function harvest(uint256 poolId) payable",
  "function pendingReward(uint256 poolId, address userAddr) view returns (uint256)",
  "function pendingRewards(uint256 poolId_, address userAddr_) view returns (address[] tokens, uint256[] amounts)",
  "function getUserInfo(uint256 poolId_, address user_) view returns (uint256 staked, address[] rewardTokens, uint256[] claimedAmounts, uint256[] pendingAmounts)",
  "function getPoolTVL(uint256 poolId) view returns (uint256 tvl)",
  "function getPoolTotalTvl() view returns (tuple(uint256 pid, address assets, uint256 tvl)[])",
];
