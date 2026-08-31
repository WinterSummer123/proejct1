import React, { useEffect, useRef, useState } from "react";

import "./vault.scss";
import Header from "../componet/header/Header";
import sortIcon from "./img/sortIcon.svg";
import safeIcon from "./img/safeIcon.svg";
import riskLevel1 from "./img/riskLevel1.svg";
import tipIcon from "./img/tipIcon.svg";

import { useLocation, useNavigate } from "react-router-dom";
import Bottom from "../componet/bottom/Bottom";
import { useProjectContext } from "../componet/ProjectProvider";
import { useConnectorContext } from "../componet/Connector/useProviderContext";
import GLOBAL_CONFIG from "../globalConfig";
import ToolUtil from "../tools/Tool";
import ContractUtil from "../tools/ContractUtil";
import { ethers } from "ethers";

function getRiskLevelImg(level) {
  switch (level) {
    case 1:
      return riskLevel1;
    default:
      return riskLevel1;
  }
}

function disposePools(originPools, userDepositInfo) {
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
    let depositedAmount = parseFloat(ethers.utils.formatUnits(userInfo.staked, pool.decimals));
    let pendingAmount;
    for (let i = 0; i < userInfo.rewardTokens.length; i++) {
      if (userInfo.rewardTokens[i].toLowerCase() === pool.address.toLowerCase()) {
        pendingAmount = userInfo.pendingAmounts[i];
      }
    }

    let earnedAmount = parseFloat(ethers.utils.formatUnits(pendingAmount, pool.decimals));

    let deposited = depositedAmount * pool.price;
    let earned = earnedAmount * pool.price;

    totalDeposit += deposited;
    totalEarned += earned;

    return {
      ...pool,
      youDepositedAmount: depositedAmount,
      youDeposited: deposited,
      unclaimedYield: earned,
      unclaimedYieldAmount: earnedAmount,
    };
  });
  return {
    pools,
    totalDeposit,
    totalEarned,
  };
}

function sortPools(originPools, sortType, isDesc) {
  originPools.sort((item1, item2) => {
    if (sortType === -1) {
      return 0;
    }
    if (sortType === 0) {
      return isDesc === 1 ? item1.tvl - item2.tvl : item2.tvl - item1.tvl;
    }
    if (sortType === 1) {
      return isDesc === 1 ? item1.totalApr - item2.totalApr : item2.totalApr - item1.totalApr;
    }
    return 0;
  });
}

export default function Vault() {
  const [sortType, setSortType] = useState(-1); //-1 none 0 TVL 1 APR
  const [isDesc, setIsDesc] = useState(0);
  const [userDepositInfo, setUserDepositInfo] = useState({});
  const [showAll, setShowAll] = useState(true);
  const { currentAccount, currentChain } = useConnectorContext();
  const project = useProjectContext();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const interRef = useRef(null);

  let totalTvl = 0,
    averageApy = 0,
    currentUserDeposited = 0,
    currentUserEarned = 0;

  let isFarm = pathname.toLowerCase().indexOf("Farm") >= 0;

  let pools = GLOBAL_CONFIG[currentChain].poolList.filter((item) => item.isLp === isFarm);

  if (project.loaded) {
    totalTvl = project.dataInfo[currentChain].totalTvl;
    pools = project.dataInfo[currentChain].poolList.filter((item) => item.isLp === isFarm);
  }
  let ret = disposePools(pools, userDepositInfo);
  pools = ret.pools;
  currentUserDeposited = ret.totalDeposit;
  currentUserEarned = ret.totalEarned;
  sortPools(pools, sortType, isDesc);

  let sum = 0,
    count = 0;
  pools
    .filter((pool) => !pool.isLp)
    .forEach((item) => {
      sum += item.boostApr + item.reinvestmentApr + item.poolApr;
      count++;
    });
  averageApy = sum / count;

  let topApyList = pools
    .slice()
    .sort((p1, p2) => {
      return p2.totalApr - p1.totalApr;
    })
    .slice(0, 3);

  if (!showAll) {
    pools = pools.filter((item) => item.youDeposited !== 0);
  }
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

  useEffect(() => {
    loadUserInfo(currentAccount);
    interRef.current = setInterval(() => {
      loadUserInfo(currentAccount);
    }, 10 * 1000);

    return () => {
      clearInterval(interRef.current);
    };
  }, [currentAccount, currentChain]);

  function handleSortClick(newSortType) {
    if (newSortType !== sortType) {
      setSortType(newSortType);
      setIsDesc(0);
      return;
    }
    if (isDesc === 1) {
      setSortType(-1);
      setIsDesc(0);
      return;
    }
    setIsDesc(1);
  }

  return (
    <div id="vault">
      <Header />
      <div className="vault-header">
        <div className="title">
          <div className="info">
            <p>Vault</p>
            <p>Supply single assets as loans and earn multi-layer incentives!</p>
          </div>
          <div className="info-right">
            <div>
              <span>TVL</span>
              <span>{ToolUtil.formatNumber(totalTvl)}</span>
            </div>
            <div>
              <span>Average APY</span>
              <span>{ToolUtil.formatPercentage(averageApy)}</span>
            </div>
          </div>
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
        <div className="data-overview">
          <div className="data-panel">
            <div className="panel-title">Top APY</div>
            <div className="panel-data">
              {topApyList.map((pool, index) => {
                return (
                  <div className="data-item" key={index}>
                    <div key={pool.toke}>
                      <img src={pool.logo} alt="" />
                      <span>{pool.tokenName}</span>
                    </div>
                    <div>{ToolUtil.formatPercentage(pool.totalApr)}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="data-panel">
            <div className="panel-title">My Portfolio</div>
            <div className="panel-data">
              <div className="data-item">
                <div>Deposits</div>
                <div>{ToolUtil.formatPrice(currentUserDeposited)}</div>
              </div>
              <div className="data-item">
                <div>Earnings</div>
                <div>
                  {currentUserEarned < 0.01
                    ? currentUserEarned === 0
                      ? "$0"
                      : "<$0.01"
                    : ToolUtil.formatPrice(currentUserEarned)}
                </div>
              </div>
              <div className="data-item"></div>
            </div>
          </div>
        </div>
      </div>
      <div className="vault-list-wrapper">
        <div className="vault-list-action">
          <span
            className={showAll ? "active" : ""}
            onClick={() => {
              setShowAll(true);
            }}
          >
            All
          </span>
          <span
            className={!showAll ? "active" : ""}
            onClick={() => {
              setShowAll(false);
            }}
          >
            My Pool
          </span>
        </div>
        <div className="vault-list">
          <div className="list-header">
            <div>Token</div>
            <div>Market</div>
            <div
              style={{ cursor: "pointer" }}
              className={sortType === 0 ? "sort" : ""}
              onClick={() => {
                handleSortClick(0);
              }}
            >
              <span>TVL</span>
              <img src={sortIcon} alt="" />
            </div>
            <div>Risk Level</div>
            <div
              style={{ cursor: "pointer" }}
              className={sortType === 1 ? "sort" : ""}
              onClick={() => {
                handleSortClick(1);
              }}
            >
              <span>Reward APY</span>
              <img src={sortIcon} alt="" />
            </div>
            <div
              style={{ cursor: "pointer" }}
              className={sortType === 2 ? "sort" : ""}
              onClick={() => {
                handleSortClick(2);
              }}
            >
              <span>Deposited</span>
              <img src={sortIcon} alt="" />
            </div>
            <div>Available Yield</div>
          </div>
          <div className="list-body">
            {pools.map((pool) => {
              return (
                <div
                  key={pool.id}
                  className="pool-item"
                  data-key={pool.id === 200 || pool.id === 204 ? "activity" : ""}
                  onClick={() => {
                    nav(`/Vault/${pool.farmAddress}/${pool.address}`);
                  }}
                >
                  <div className="item-coin" data-name="Token">
                    <img src={pool.logo} alt="" />
                    <div>
                      <div>
                        <span>{pool.tokenName}</span>
                        <img src={safeIcon} alt="" />
                      </div>
                      <div>
                        {pool.properties.map((item, index) => {
                          return (
                            <span key={index} style={item.style}>
                              {item.text}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="item-platform" data-name="Market">
                    <img src={pool.platformImg} alt="" />
                    {pool.platformImg2 ? (
                      <img className="item-img" src={pool.platformImg2} />
                    ) : (
                      <span>{pool.platform}</span>
                    )}
                  </div>
                  <div className="item-tvl" data-name="TVL">
                    <span>{ToolUtil.formatPrice(pool.tvl)}</span>
                    <span>
                      {pool.tvlAmount < 0.01
                        ? pool.tvlAmount !== 0
                          ? "<0.01"
                          : "0"
                        : ToolUtil.formatNumber(pool.tvlAmount)}
                    </span>
                  </div>
                  <div className="item-risk" data-name="Risk Level">
                    <img src={getRiskLevelImg(pool.riskLevel)} alt="" />
                  </div>
                  <div className="item-apy" data-name="Reward APY">
                    <div>
                      <div>
                        <span>{ToolUtil.formatPercentage(pool.totalApr)}</span>
                        <img src={tipIcon} alt="" />
                      </div>
                      <div className="tip-panel">
                        <div className="first">
                          <span>Strategy</span>
                          <span>{ToolUtil.formatPercentage(pool.poolApr + pool.reinvestmentApr)}</span>
                        </div>
                        <div>
                          <span>Boost (in $xSX)</span>
                          <span>{ToolUtil.formatPercentage(pool.boostApr)}</span>
                        </div>

                        <div>
                          <span>Total Reward APY</span>
                          <span>{ToolUtil.formatPercentage(pool.totalApr)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="item-deposited" data-name="Deposited">
                    <span>{ToolUtil.formatPrice(pool.youDeposited)}</span>
                    <span>
                      {pool.youDepositedAmount < 0.01
                        ? pool.youDepositedAmount === 0
                          ? "0"
                          : "<0.01"
                        : ToolUtil.formatNumber(pool.youDepositedAmount)}
                    </span>
                  </div>
                  <div className="item-yield" data-name="Unclaimed Yield">
                    <span>
                      {pool.unclaimedYield < 0.01
                        ? pool.unclaimedYield === 0
                          ? "$0"
                          : "<$0.01"
                        : ToolUtil.formatPrice(pool.unclaimedYield)}
                    </span>
                    <span>
                      {pool.unclaimedYieldAmount < 0.01
                        ? pool.unclaimedYieldAmount === 0
                          ? "0"
                          : "<0.01"
                        : ToolUtil.formatNumber(pool.unclaimedYieldAmount)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="bar"></div>
      <Bottom />
    </div>
  );
}
