import React, { useEffect, useRef, useState } from "react";

import "./operation.scss";
import Highcharts from "highcharts/highstock";
import Header from "../componet/header/Header";
import backImg from "./img/backIcon.svg";
import tipIcon from "./img/tipIcon.svg";
import Bottom from "../componet/bottom/Bottom";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import ToolUtil from "../tools/Tool";
import GLOBAL_CONFIG from "../globalConfig";
import { useProjectContext } from "../componet/ProjectProvider";
import { useConnectorContext } from "../componet/Connector/useProviderContext";
import { ethers } from "ethers";
import ContractUtil from "../tools/ContractUtil";
import ConnectorPanel from "../componet/Connector/ConnectorPanel";
import Tip from "../componet/Tip/Tip";
import Loading from "../componet/loading/Loading";

const ZERO = ethers.utils.parseEther("0");
export default function Operation() {
  const [walletAmount, setWalletAmount] = useState(ZERO);
  const [depositAmount, setDepositAmount] = useState(ZERO);
  const [approveAmount, setApproveAmount] = useState(ZERO);
  const [earnedAmount, setEarnedAmount] = useState(ZERO);
  const [showConnector, setShowConnector] = useState(false);

  const [depositedInputValue, setDepositedInputValue] = useState("");
  const [withdrawInputValue, setWithdrawInputValue] = useState("");
  const [isDeposit, setIsDeposit] = useState(true);

  const [introductionIndex, setIntroductionIndex] = useState(0);

  const { provider, currentAccount, currentChain } = useConnectorContext();
  const project = useProjectContext();

  const loadingRef = useRef(null);
  const tipRef = useRef(null);
  const interRef = useRef(null);
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { coinAddress, farmAddress } = useParams();

  let isLp = pathname.toLowerCase().indexOf("Farm") > -1;
  let pool = GLOBAL_CONFIG[currentChain].poolList.find(
    (item) => item.address === coinAddress && item.farmAddress === farmAddress,
  );
  if (project.loaded) {
    pool = project.dataInfo[currentChain].poolList.find(
      (item) => item.address === coinAddress && item.farmAddress === farmAddress,
    );
  }

  if (pool === undefined) {
    pool = GLOBAL_CONFIG[currentChain].poolList.find((item) => item.isLp === isLp);
    if (project.loaded) {
      pool = project.dataInfo[currentChain].poolList.find((item) => item.isLp === isLp);
    }
  }

  let viewWalletAmount = parseFloat(ethers.utils.formatUnits(walletAmount, pool.decimals)),
    viewDepositAmount = parseFloat(ethers.utils.formatUnits(depositAmount, pool.decimals)),
    viewEarnedAmount = parseFloat(ethers.utils.formatUnits(earnedAmount, pool.decimals)),
    viewApproveAmount = parseFloat(ethers.utils.formatUnits(approveAmount, pool.decimals)),
    assetPrice = pool.price;
  let showApprove = depositedInputValue !== "" && parseFloat(depositedInputValue) > viewApproveAmount;

  async function initChart() {
    let times = 0;
    let data = undefined;
    while (times < 3) {
      let ret;
      try {
        ret = await axios.get(pool.coingeckoDataLlink);
        data = ret.data;
        ToolUtil.save(`springx-${pool.coingeckoKey}`, JSON.stringify(ret.data));
        break;
      } catch (error) {
        await ToolUtil.sleep(2);
        times++;
        continue;
      }
    }

    if (data === undefined) {
      data = ToolUtil.load(`springx-${pool.coingeckoKey}`);
      if (data === undefined) {
        return;
      }
      data = JSON.parse(data);
    }

    try {
      let chart = Highcharts.stockChart("chartContainer", {
        chart: {
          type: "candlestick",
          backgroundColor: "#161F1D",
        },
        credits: {
          text: "SpringX.finance",
          href: "",
        },
        tooltip: {
          borderColor: "none",
        },
        navigator: false,
        scrollbar: false,
        rangeSelector: false,
        plotOptions: {
          candlestick: {
            color: "red",
            lineColor: "red",
            upColor: "green",
            upLineColor: "green",
          },
        },
        yAxis: {
          // tickInterval: 500,
          labels: {
            align: "left",
            style: {
              color: "#fff",
              fontSize: "0.6em",
            },
          },

          // visible: false,
        },
        xAxis: {
          alignTicks: false,
          lineColor: "#fff",
          tickColor: "#fff",
          labels: {
            style: {
              color: "#fff",
              fontSize: "0.6em",
            },
          },
        },

        series: [
          {
            name: `${pool.tokenName || ""} Series Price`,
            data: data,
          },
        ],
      });
    } catch (error) {}
  }

  useEffect(() => {
    initChart();
  }, []);

  async function loadUserDepositInfo(currentAccount) {
    if (ToolUtil.isAccountBlank(currentAccount)) {
      setDepositAmount(ZERO);
      setEarnedAmount(ZERO);
      return;
    }
    let userInfo = await ContractUtil.getUserInfo(pool.pid, currentAccount, pool.farmAddress, currentChain);
    if (userInfo === undefined) {
      return;
    }

    let pendingAmount;
    for (let i = 0; i < userInfo.rewardTokens.length; i++) {
      if (userInfo.rewardTokens[i].toLowerCase() === pool.address.toLowerCase()) {
        pendingAmount = userInfo.pendingAmounts[i];
      }
    }

    setDepositAmount(userInfo.staked);
    setEarnedAmount(pendingAmount);
  }

  async function loadUserWalletInfo(currentAccount) {
    if (ToolUtil.isAccountBlank(currentAccount)) {
      setApproveAmount(ZERO);
      setWalletAmount(ZERO);
      return;
    }

    let ret = await ContractUtil.getTokenAllowance(pool.address, pool.farmAddress, currentAccount, currentChain);
    if (ret !== undefined) {
      setApproveAmount(ret);
    }

    ret = await ContractUtil.getTokenBalance(currentAccount, pool.address, currentChain);
    if (ret !== undefined) {
      setWalletAmount(ret);
    }
  }

  useEffect(() => {
    loadUserDepositInfo(currentAccount);
    loadUserWalletInfo(currentAccount);

    interRef.current = setInterval(() => {
      loadUserDepositInfo(currentAccount);
    }, 10 * 1000);

    return () => {
      clearInterval(interRef.current);
    };
  }, [currentAccount]);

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
      await ContractUtil.approveToken(pool.address, pool.farmAddress, provider);
      loadUserWalletInfo(currentAccount);
    } catch (error) {
      tipRef.current.tip(error.reason || error.message);
      console.log(JSON.stringify(error));
    }
    loadingRef.current.hide();
  }

  async function handleDeposit() {
    debugger;
    let ret = await ContractUtil.detectChain(provider, currentChain);
    if (!ret.status) {
      tipRef.current.tip(ret.message);
      return;
    }

    if (ToolUtil.isValueBlank(depositedInputValue)) {
      return;
    }
    let inputAmount = ethers.utils.parseUnits(depositedInputValue.toString(), pool.decimals);

    if (inputAmount.gt(walletAmount)) {
      setDepositedInputValue(ethers.utils.formatUnits(walletAmount, pool.decimals));
      inputAmount = walletAmount;
    }

    try {
      loadingRef.current.show();
      await ContractUtil.deposit(pool.pid, pool.address, inputAmount, pool.farmAddress, provider);
      await loadUserDepositInfo(currentAccount);
      await loadUserWalletInfo(currentAccount);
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

    let amount = ethers.utils.parseUnits(withdrawInputValue.toString(), pool.decimals);

    if (amount.gt(depositAmount)) {
      setWithdrawInputValue(ethers.utils.formatUnits(depositAmount, pool.decimals));
      amount = depositAmount;
    }

    try {
      loadingRef.current.show();
      await ContractUtil.withdraw(pool.pid, amount, pool.farmAddress, provider);
      loadUserDepositInfo(currentAccount);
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
      loadUserDepositInfo(currentAccount);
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
      return ToolUtil.fixDecimal(value, fixedNum, viewWalletAmount, pool.decimals);
    } else {
      return ToolUtil.fixDecimal(value, fixedNum, viewDepositAmount, pool.decimals);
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
      let value = ethers.utils.formatUnits(walletAmount, pool.decimals);
      setDepositedInputValue(value);
    } else {
      let value = ethers.utils.formatUnits(depositAmount, pool.decimals);
      setWithdrawInputValue(value);
    }
  }

  return (
    <>
      <div id="operation">
        <Header />
        <div className="operation-header">
          <div
            className="back-action"
            onClick={() => {
              nav("/Vault");
            }}
          >
            <img src={backImg} alt="" />
            <span>Go Back</span>
          </div>
          <div className="asset-info">
            <div className="asset-name">
              <img src={pool.logo} alt="" />
              <span>{pool.tokenName}</span>
            </div>
            <div className="asset-meta-wrapper">
              <div className="meta">
                <span>TVL</span>
                <span>{ToolUtil.formatPrice(pool.tvl)}</span>
              </div>
              <div className="meta">
                <span>APY</span>
                <span>{ToolUtil.formatPercentage(pool.totalApr)}</span>
              </div>
              <div className="meta">
                <span>Price</span>
                <span>{ToolUtil.formatPrice(pool.price)}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="operation-main">
          <div className="operation-left">
            <div className="rewardInfo-panel">
              <div className="panel-header">
                <div className="title">
                  <span>Reward APY</span>
                  <span>{ToolUtil.formatPercentage(pool.totalApr)}</span>
                </div>
                <div className="data-wrapper">
                  <div>
                    <span>Treasury</span>
                    <span>{ToolUtil.formatPercentage(pool.reinvestmentApr)}</span>
                  </div>
                  <div>
                    <span>Strategy</span>
                    <span>{ToolUtil.formatPercentage(pool.poolApr)}</span>
                  </div>
                  <div>
                    <span>Boost</span>
                    <span>{ToolUtil.formatPercentage(pool.boostApr)}</span>
                  </div>
                </div>
              </div>
              <div className="price-chart">
                <div className="title">Price</div>
                <div id="chartContainer">Loading...</div>
              </div>
            </div>
            <div className="introduction-panel">
              <div className="toggle">
                <div
                  className={introductionIndex === 0 ? "active" : ""}
                  onClick={() => {
                    setIntroductionIndex(0);
                  }}
                >
                  About
                </div>
                <div
                  className={introductionIndex === 1 ? "active" : ""}
                  onClick={() => {
                    setIntroductionIndex(1);
                  }}
                >
                  Strategies
                </div>
                <div
                  className={introductionIndex === 2 ? "active" : ""}
                  onClick={() => {
                    setIntroductionIndex(2);
                  }}
                >
                  Risk
                </div>
              </div>
              <div className={introductionIndex === 0 ? "data-wrapper active" : "data-wrapper"}>
                <div className="data-row">
                  <p>Description</p>
                  {currentChain === "monad" && pool?.id === 200 ? (
                    <div>
                      SpringX’s USDC Vault leverages the Auto-Liquidity Platform (ALP) to automatically aggregate and
                      optimize yield opportunities across the Monad ecosystem. The vault deploys capital into curated
                      low-risk strategies and delivers competitive returns while remaining resilient to price
                      fluctuations and market volatility. Next to the Aave large-scale asset deployment and grounded in
                      SpringX’s yield layer, this vault transforms USDC into a high-efficiency earning position on
                      Monad.
                    </div>
                  ) : (
                    <div>
                      This vault activates SpringX’s Auto-Liquidity Platform (ALP) mechanism to optimize earning
                      opportunities on {currentChain === "plasma" ? "Plasma" : "Monad"}, such as incentives from Aave.
                      Yields with minimum risk exposure are systematically aggregated, resilient to price fluctuation
                      and other interfering factors.
                    </div>
                  )}
                </div>
                <div className="data-row">
                  <p>APY</p>
                  <div className="flex-row">
                    <div className="cell apy-cell">
                      <div>Est.APY</div>
                      <div>
                        <span>{ToolUtil.formatPercentage(pool.totalApr)}</span>
                        <img src={tipIcon} alt="" />
                        <div className="tip-panel">
                          <div>
                            <span>Strategy</span>
                            <span>{ToolUtil.formatPercentage(pool.poolApr + pool.reinvestmentApr)}</span>
                          </div>
                          <div>
                            <span>Boost (in $xSX)</span>
                            <span>{ToolUtil.formatPercentage(pool.boostApr)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="cell">
                      <div>Hist.APY</div>
                      <div>20%</div>
                    </div>
                  </div>
                </div>
                <div className="data-row">
                  <p>Fees</p>
                  <div className="flex-row">
                    <div className="cell">
                      <div>Management</div>
                      <div>0%</div>
                    </div>
                    <div className="cell fee-cell">
                      <div>Performance</div>
                      <div>
                        <span>0%</span>
                        <span>5%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className={introductionIndex === 1 ? "data-wrapper active" : "data-wrapper"}>
                <div className="data-row">
                  <div>{pool.strategyInfo}</div>
                </div>
              </div>
              <div className={introductionIndex === 2 ? "data-wrapper active" : "data-wrapper"}>
                <div className="data-row">
                  <p style={{ marginBottom: 20 }}>Risk Level: Minimum Risk</p>
                  <p>Low-Complexity Strategy</p>
                  <div>
                    This vault employs a streamlined, elegantly simple strategy with minimal moving components, ensuring
                    the underlying code remains transparent, readable, and easy to audit. Since complexity amplifies
                    risk, maintaining simplicity serves as a strong safeguard against implementation and operational
                    vulnerabilities.
                  </div>
                </div>

                <div className="data-row">
                  <p>High Market-Capitalization, Lower Volatility Assets</p>
                  <div>
                    Assets with substantial market capitalization tend to demonstrate stronger liquidity, greater price
                    stability, and reduced volatility. The tokens in this vault represent established, large-cap assets
                    that historically retain or appreciate in value more consistently than smaller, higher-risk
                    alternatives.
                  </div>
                </div>

                <div className="data-row">
                  <p>Verified Smart Contracts</p>
                  <div>
                    By default, the source code of deployed contracts is not publicly accessible. However, publishing
                    and verifying contract code on trusted block explorers is considered a hallmark of transparency and
                    best practice in decentralized finance. All smart contracts associated with this vault have been
                    thoroughly verified, enabling independent review and thereby reinforcing user trust.
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="operation-right">
            <div className="balance-panel">
              <div className="left">
                <div>Balance</div>
                <div className="icon-info">
                  <img src={pool.logo} alt="" />
                  <span>
                    {isDeposit
                      ? ToolUtil.formatNumber(viewWalletAmount, 8)
                      : viewDepositAmount === 0
                        ? "0"
                        : viewDepositAmount < 0.0001
                          ? "<0.0001"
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
                  <img src={pool.logo} alt="" />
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
              <div className="action-fee">
                <span>{isDeposit ? "Deposit" : "Withdraw"} Fee</span>
                <span>0%</span>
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
        <div className="bar"></div>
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
