import React, { useEffect, useRef, useState } from "react";

import "./vault.scss";
import Header from "../componet/header/Header";
import sortIcon from "./img/sortIcon.svg";
import { useLocation, useNavigate } from "react-router-dom";
import Bottom from "../componet/bottom/Bottom";
import { useProjectContext } from "../componet/ProjectProvider";
import { useConnectorContext } from "../componet/Connector/useProviderContext";
import GLOBAL_CONFIG from "../globalConfig";
import ToolUtil from "../tools/Tool";
import ContractUtil from "../tools/ContractUtil";
import { ethers } from "ethers";

function disposePools(originPools, userDepositInfo) {
  let totalDeposit = 0,
    totalEarned = 0;
  let pools = originPools.map((pool) => {
    let userInfo = userDepositInfo[pool.id];
    if (userInfo === undefined) {
      return pool;
    }
    let deposited = parseFloat(ethers.utils.formatUnits(userInfo.staked, pool.decimals)) * pool.price;
    let earned = parseFloat(ethers.utils.formatUnits(userInfo.pending, pool.decimals)) * pool.price;
    totalDeposit += deposited;
    totalEarned += earned;

    return {
      ...pool,
      youDeposited: deposited,
      unclaimedYield: earned,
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
      return isDesc === 1 ? item1.boostApr - item2.boostApr : item2.boostApr - item1.boostApr;
    }
  });
}

export default function Vault() {
  const [sortType, setSortType] = useState(-1); //-1 none 0 TVL 1 APR
  const [isDesc, setIsDesc] = useState(0);
  const [userDepositInfo, setUserDepositInfo] = useState({});
  const [showAll, setShowAll] = useState(true);
  const { currentAccount } = useConnectorContext();
  const project = useProjectContext();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const interRef = useRef(null);

  let totalTvl = 0,
    currentUserDeposited = 0,
    currentUserEarned = 0;

  let isFarm = pathname.toLowerCase().indexOf("Farm") >= 0;
  let pools = GLOBAL_CONFIG.poolList.filter((item) => item.isLp === isFarm);

  if (project.loaded) {
    totalTvl = project.projectInfo.totalTvl;
    pools = project.poolList.filter((item) => item.isLp === isFarm);
  }
  let ret = disposePools(pools, userDepositInfo);
  pools = ret.pools;
  currentUserDeposited = ret.totalDeposit;
  currentUserEarned = ret.totalEarned;
  sortPools(pools, sortType, isDesc);
  if (!showAll) {
    pools = pools.filter((item) => item.youDeposited !== 0);
  }

  async function loadUserInfo(currentAccount) {
    if (ToolUtil.isAccountBlank(currentAccount)) {
      setUserDepositInfo({});
      return;
    }

    let reqPromise = pools.map((pool) => {
      return ContractUtil.getUserInfo(pool.pid, currentAccount, pool.farmAddress);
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
  }, [currentAccount]);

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
          <p>Vault</p>
          <p>Supply single-assets as loans, earn bluechips and native token reward!</p>
        </div>
        <div className="data-panel">
          <div className="data-item">
            <span>Total Supplied</span>
            <span>{ToolUtil.formatPrice(totalTvl)}</span>
          </div>
          <div className="data-item">
            <span>Deposits</span>
            <span>{ToolUtil.formatPrice(currentUserDeposited)}</span>
          </div>
          <div className="data-item">
            <span>Earnings</span>
            <span>{currentUserEarned < 0.01 ? (currentUserEarned === 0 ? "$0" : "<$0.01") : ToolUtil.formatPrice(currentUserEarned)}</span>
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
            <div>Coin</div>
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
            <div
              style={{ cursor: "pointer" }}
              className={sortType === 1 ? "sort" : ""}
              onClick={() => {
                handleSortClick(1);
              }}
            >
              <span>APR</span>
              <img src={sortIcon} alt="" />
            </div>
            <div>Deposited</div>
            <div>Unclaimed Yield</div>
          </div>
          <div className="list-body">
            {pools.map((pool) => {
              return (
                <div
                  key={pool.id}
                  className="pool-item"
                  onClick={() => {
                    nav(`/Vault/${pool.farmAddress}/${pool.address}`);
                  }}
                >
                  <div className="item-coin" data-name="Coin">
                    <img src={pool.logo} alt="" />
                    <div>
                      <span>{pool.tokenName}</span>
                      <span>{pool.platform}</span>
                    </div>
                  </div>
                  <div className="item-tvl" data-name="TVL">
                    {ToolUtil.formatPrice(pool.tvl)}
                  </div>
                  <div className="item-apr" data-name="APR">
                    {ToolUtil.formatPercentage(pool.boostApr)}
                  </div>
                  <div className="item-deposited" data-name="Deposited">
                    {ToolUtil.formatPrice(pool.youDeposited)}
                  </div>
                  <div className="item-yield" data-name="Unclaimed Yield">
                    {pool.unclaimedYield < 0.01 ? (pool.unclaimedYield == 0 ? "$0" : "<$0.01") : ToolUtil.formatPrice(pool.unclaimedYield)}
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
