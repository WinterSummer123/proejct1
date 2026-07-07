import { useEffect, useRef, useState } from "react";
import "./stake.scss";
import dottedImg from "./img/dotted.svg";
import Header from "../componet/header/Header";
import Bottom from "../componet/bottom/Bottom";
import ToolUtil from "../tools/Tool";
import { ethers } from "ethers";
import GLOBAL_CONFIG from "../globalConfig";
import ContractUtil from "../tools/ContractUtil";
import { useConnectorContext } from "../componet/Connector/useProviderContext";
import Loading from "../componet/loading/Loading";
import Tip from "../componet/Tip/Tip";
import ConnectorPanel from "../componet/Connector/ConnectorPanel";
import { useProjectContext } from "../componet/ProjectProvider";

function disposePools(originPools, userDepositInfo, currentChain) {
  let totalDeposit = 0,
    totalEarned = 0;
  let pools = originPools.map((pool) => {
    let userInfo = userDepositInfo[pool.id];

    if (userInfo === undefined) {
      return {
        ...pool,
        youDepositedAmount: 0,
        unclaimedYieldAmount: 0,
      };
    }
    let depositedAmount = parseFloat(
      ethers.utils.formatUnits(userInfo.staked, GLOBAL_CONFIG[currentChain].pointTokenInfo.decimals),
    );
    let pendingAmount;
    for (let i = 0; i < userInfo.rewardTokens.length; i++) {
      if (userInfo.rewardTokens[i].toLowerCase() === pool.address.toLowerCase()) {
        pendingAmount = userInfo.pendingAmounts[i];
        break;
      }
    }
    let earnedAmount = parseFloat(ethers.utils.formatUnits(pendingAmount, pool.decimals));

    let earned = earnedAmount * pool.price;

    return {
      ...pool,
      youDeposited: userInfo.staked,
      youDepositedAmount: depositedAmount,
      unclaimedYield: earned,
      unclaimedYieldAmount: earnedAmount,
    };
  });
  return {
    pools,
  };
}

const ZERO = ethers.constants.Zero;
export default function Stake() {
  const [walletAmount, setWalletAmount] = useState(ZERO);
  const [approveAmount, setApproveAmount] = useState(ZERO);
  const [showConnector, setShowConnector] = useState(false);
  const [userDepositInfo, setUserDepositInfo] = useState({});
  const [currentPoolIndex, setCurrentPoolIndex] = useState(0);

  const [depositedInputValue, setDepositedInputValue] = useState("");
  const [withdrawInputValue, setWithdrawInputValue] = useState("");
  const [isDeposit, setIsDeposit] = useState(true);

  const { provider, currentAccount, currentChain } = useConnectorContext();
  const loadingRef = useRef(null);
  const tipRef = useRef(null);
  const interRef = useRef(null);

  const project = useProjectContext();

  let pools = GLOBAL_CONFIG[currentChain].stakedList;
  if (project.loaded) {
    pools = [...project.dataInfo[currentChain].stakedList];
  }

  let ret = disposePools(pools, userDepositInfo, currentChain);
  pools = ret.pools;

  let pool = pools[currentPoolIndex];

  let decimals = GLOBAL_CONFIG[currentChain].pointTokenInfo.decimals;

  let viewWalletAmount = ethers.utils.formatUnits(walletAmount, decimals),
    viewDepositAmount = pool.youDepositedAmount,
    viewEarnedAmount = pool.unclaimedYieldAmount,
    viewApproveAmount = ethers.utils.formatUnits(approveAmount, decimals);

  let showApprove = depositedInputValue !== "" && parseFloat(depositedInputValue) > parseFloat(viewApproveAmount);

  useEffect(() => {
    loadUserInfo(currentAccount);
    loadUserWalletInfo(currentAccount);
    interRef.current = setInterval(() => {
      loadUserInfo(currentAccount);
    }, 20 * 1000);

    return () => {
      clearInterval(interRef.current);
    };
  }, [currentAccount, currentChain]);

  async function loadUserInfo(currentAccount) {
    if (ToolUtil.isAccountBlank(currentAccount)) {
      setUserDepositInfo({});
      return;
    }

    let reqPromise = pools.map((pool) => {
      return ContractUtil.getUserInfo(pool.pid, currentAccount, pool.farmAddress, currentChain);
    });
    let repArray = await Promise.all(reqPromise);
    let retMap = {};
    for (let index = 0; index < pools.length; index++) {
      retMap[pools[index].id] = repArray[index];
    }
    setUserDepositInfo(retMap);
  }

  async function loadUserWalletInfo(currentAccount) {
    if (ToolUtil.isAccountBlank(currentAccount)) {
      setApproveAmount(ZERO);
      setWalletAmount(ZERO);
      return;
    }

    let ret = await ContractUtil.getTokenAllowance(
      GLOBAL_CONFIG[currentChain].pointTokenInfo.address,
      pool.farmAddress,
      currentAccount,
      currentChain,
    );
    if (ret !== undefined) {
      setApproveAmount(ret);
    }

    ret = await ContractUtil.getTokenBalance(
      currentAccount,
      GLOBAL_CONFIG[currentChain].pointTokenInfo.address,
      currentChain,
    );
    if (ret !== undefined) {
      setWalletAmount(ret);
    }
  }

  async function handleApprove() {
    if (ToolUtil.isAccountBlank(currentAccount)) {
      setShowConnector(true);
      return;
    }
    let ret = await ContractUtil.detectChain(provider, currentChain);

    if (!ret.status) {
      tipRef.current.tip(ret.message);
      return;
    }

    try {
      loadingRef.current.show();
      await ContractUtil.approveToken(GLOBAL_CONFIG[currentChain].pointTokenInfo.address, pool.farmAddress, provider);
      loadUserWalletInfo(currentAccount);
    } catch (error) {
      tipRef.current.tip(error.reason || error.message);
      console.log(JSON.stringify(error));
    }
    loadingRef.current.hide();
  }

  async function handleDeposit() {
    let ret = await ContractUtil.detectChain(provider, currentChain);
    if (!ret.status) {
      tipRef.current.tip(ret.message);
      return;
    }

    if (ToolUtil.isValueBlank(depositedInputValue)) {
      return;
    }
    let inputAmount = ethers.utils.parseUnits(
      depositedInputValue.toString(),
      GLOBAL_CONFIG[currentChain].pointTokenInfo.decimals,
    );

    if (inputAmount.gt(walletAmount)) {
      setDepositedInputValue(viewWalletAmount.toString());
      inputAmount = walletAmount;
    }
    try {
      loadingRef.current.show();
      await ContractUtil.deposit(
        pool.pid,
        GLOBAL_CONFIG[currentChain].pointTokenInfo.address,
        inputAmount,
        pool.farmAddress,
        provider,
      );
      loadUserInfo(currentAccount);
      loadUserWalletInfo(currentAccount);
      setDepositedInputValue("");
    } catch (error) {
      tipRef.current.tip(error.reason || error.message);
    }
    loadingRef.current.hide();
  }

  async function handleWithdraw() {
    let ret = await ContractUtil.detectChain(provider, currentChain);
    if (!ret.status) {
      tipRef.current.tip(ret.message);
      return;
    }

    if (ToolUtil.isValueBlank(withdrawInputValue)) {
      return;
    }

    let amount = ethers.utils.parseUnits(
      withdrawInputValue.toString(),
      GLOBAL_CONFIG[currentChain].pointTokenInfo.decimals,
    );

    if (amount.gt(pool.youDeposited)) {
      setWithdrawInputValue(viewDepositAmount.toString());
      amount = pool.youDeposited;
    }

    try {
      loadingRef.current.show();
      await ContractUtil.withdraw(pool.pid, amount, pool.farmAddress, provider);
      loadUserInfo(currentAccount);
      loadUserWalletInfo(currentAccount);
      setWithdrawInputValue("");
    } catch (error) {
      tipRef.current.tip(error.reason || error.message);
    }
    loadingRef.current.hide();
  }

  async function handleClaim() {
    if (viewEarnedAmount === 0) {
      return;
    }
    let ret = await ContractUtil.detectChain(provider, currentChain);
    if (!ret.status) {
      tipRef.current.tip(ret.message);
      return;
    }
    try {
      loadingRef.current.show();
      await ContractUtil.harvest(pool.pid, pool.farmAddress, provider);
      loadUserInfo(currentAccount);
    } catch (error) {
      console.log(error);
      tipRef.current.tip(error.reason || error.message);
    }
    loadingRef.current.hide();
  }

  let fixedNum = pool.decimals;

  function fixUserInputValue(value, isDeposit) {
    if (value.startsWith(".")) {
      value = "0" + value;
    }
    if (isDeposit) {
      return ToolUtil.fixDecimal(
        value,
        fixedNum,
        viewWalletAmount,
        GLOBAL_CONFIG[currentChain].pointTokenInfo.decimals,
      );
    } else {
      return ToolUtil.fixDecimal(
        value,
        fixedNum,
        viewDepositAmount,
        GLOBAL_CONFIG[currentChain].pointTokenInfo.decimals,
      );
    }
  }

  function handleInputChange(e, isDeposit) {
    let preValue = e.target.value;
    let newValue = fixUserInputValue(preValue, isDeposit);
    if (isDeposit) {
      if (newValue !== preValue) {
        setDepositedInputValue(newValue);
        e.target.value = newValue;
      } else {
        setDepositedInputValue(preValue);
      }
    } else {
      if (newValue !== preValue) {
        setWithdrawInputValue(newValue);
        e.target.value = newValue;
      } else {
        setWithdrawInputValue(preValue);
      }
    }
  }

  function handleKeyDown(e) {
    let key = e.key;
    if (new Set(["e", "-"]).has(key)) {
      e.preventDefault();
    }
  }

  function handleWheel(e) {
    e.target.blur();
  }

  function handleMaxClick() {
    if (isDeposit) {
      let value = ToolUtil.trimZero(viewWalletAmount);
      setDepositedInputValue(value);
    } else {
      let value = ToolUtil.trimZero(viewDepositAmount);
      setWithdrawInputValue(value);
    }
  }

  return (
    <>
      <div id="stake">
        <Header />
        <div className="stake-header">
          <div className="title">
            <p>Stake</p>
            <p>Stake your $xSX in the unique Mining pools and unlock the whopping yield!</p>
          </div>
          <div className="announcement">
            <div className="left">
              <img src="/assets/coins/merkl_coin.png" alt="" />
              <div className="right">
                <p>
                  <b>SpringX campaign on Merkl</b>
                  <i>GMT 9:00 June 26th, 2026 - GMT 9:00 July 3rd, 2026</i>
                </p>
                <p>Stake in vaults & Receive $xSX to qualify for Merkl rewards in USDT0</p>
                <p>
                  <b>DO NOT</b> Deposit your $xSX in the staking pools during the campaign
                </p>
              </div>
            </div>
            <div
              className="right"
              onClick={() => {
                window.open("https://app.merkl.xyz/opportunities/2941478240852946989", "_blank");
              }}
            >
              <img src="/assets/gift.svg" alt="" />
              <span>View Campaign</span>
            </div>
          </div>
          <div className="isnstruction-panle">
            <div className="step">
              <div>
                <span>Step1</span>
                <img src={dottedImg} alt="" />
              </div>
              <div>Stake in vaults & earn $xSX.</div>
            </div>
            <div className="step">
              <div>
                <span>Step2</span>
                <img src={dottedImg} alt="" />
              </div>
              <div>Stake $xSX in the mining pools.</div>
            </div>
            <div className="step">
              <div>
                <span>Step3</span>
              </div>
              <div>Earn & enjoy the yield.</div>
            </div>
          </div>
        </div>
        <div className="stake-list-wrapper">
          <div>Select a pool</div>
          <div>
            <div className="pool-list">
              <div className="list-header">
                <div>Reward Token</div>
                <div>Total Staked</div>
                <div>APR</div>
                <div>Your Staked</div>
                <div>Yield</div>
              </div>
              <div className="list-body">
                {pools.map((pool, index) => {
                  return (
                    <div
                      className={currentPoolIndex === index ? "pool-item active" : "pool-item"}
                      key={index}
                      onClick={() => {
                        setCurrentPoolIndex(index);
                      }}
                    >
                      <div className="item-icon" data-name="Token">
                        <img src={pool.logo} alt="" />
                        <span>{pool.tokenName}</span>
                      </div>
                      <div data-name="Total Staked">{ToolUtil.formatNumber(pool.tvl, 6)}</div>
                      <div data-name="APR">{ToolUtil.formatPercentage(pool.apy)}</div>
                      <div data-name="Your Staked">{ToolUtil.formatNumber(pool.youDepositedAmount, 6)}</div>
                      <div data-name="Yield">{ToolUtil.formatPrice(pool.unclaimedYield)}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="pool-operation">
              <div className="balance-panel">
                <div className="left">
                  <div>Balance</div>
                  <div className="icon-info">
                    <img src={GLOBAL_CONFIG[currentChain].pointTokenInfo.logo} alt="" />
                    <span>
                      {isDeposit
                        ? parseFloat(viewWalletAmount) < 0.0001
                          ? parseFloat(viewWalletAmount) === 0
                            ? "0"
                            : "<0.0001"
                          : ToolUtil.formatNumber(viewWalletAmount, 4)
                        : parseFloat(viewDepositAmount) < 0.0001
                          ? parseFloat(viewDepositAmount) === 0
                            ? "0"
                            : "<0.0001"
                          : ToolUtil.formatNumber(viewDepositAmount, 4)}
                    </span>
                  </div>
                </div>
                <div className="right">
                  <div className="earnings">
                    <div>Your Earnings</div>
                    <div className="icon-info">
                      <img src={pool.logo} alt="" />
                      <span>
                        {viewEarnedAmount < 0.0001
                          ? viewEarnedAmount === 0
                            ? "0"
                            : "<0.0001"
                          : ToolUtil.formatNumber(viewEarnedAmount, 4)}
                      </span>
                    </div>
                  </div>
                  <div className={viewEarnedAmount > 0 ? "claim-action active" : "claim-action"} onClick={handleClaim}>
                    Claim
                  </div>
                </div>
              </div>
              <div className="action-panel">
                <div className="toggle">
                  <div
                    className={isDeposit ? "active" : ""}
                    onClick={() => {
                      setIsDeposit(true);
                    }}
                  >
                    Deposit
                  </div>
                  <div
                    className={!isDeposit ? "active" : ""}
                    onClick={() => {
                      setIsDeposit(false);
                    }}
                  >
                    Withdraw
                  </div>
                </div>
                <div className="input-wrapper">
                  <div className="left">
                    <img src={GLOBAL_CONFIG[currentChain].pointTokenInfo.logo} alt="" />
                    {isDeposit ? (
                      <input
                        key="deposit"
                        type="number"
                        placeholder="0.00"
                        value={depositedInputValue}
                        onChange={(e) => {
                          handleInputChange(e, true);
                        }}
                        onKeyDown={handleKeyDown}
                        onWheel={handleWheel}
                      />
                    ) : (
                      <input
                        key="withdraw"
                        type="number"
                        placeholder="0.00"
                        value={withdrawInputValue}
                        onChange={(e) => {
                          handleInputChange(e, false);
                        }}
                        onKeyDown={handleKeyDown}
                        onWheel={handleWheel}
                      />
                    )}
                  </div>
                  <div className="right" onClick={handleMaxClick}>
                    Max
                  </div>
                </div>

                <div className="action-step">
                  {isDeposit && (
                    <>
                      <span>1</span>
                      <span></span>
                      <span>2</span>
                    </>
                  )}
                </div>
                <div className="action-button-panel">
                  {isDeposit ? (
                    <>
                      <div className={showApprove ? "active" : ""} onClick={handleApprove}>
                        Approve
                      </div>
                      <div className={!showApprove ? "active" : ""} onClick={handleDeposit}>
                        Deposit
                      </div>
                    </>
                  ) : (
                    <div className="active" onClick={handleWithdraw}>
                      Withdraw
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        <Bottom />
      </div>
      <Loading ref={loadingRef} />
      <Tip ref={tipRef} />
      {showConnector && (
        <ConnectorPanel
          closeCallback={() => {
            setShowConnector(false);
          }}
        />
      )}
    </>
  );
}
