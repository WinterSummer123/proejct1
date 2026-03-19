import { useRef, useState } from "react";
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

const ZERO = ethers.constants.Zero;
export default function Stake() {
  const [walletAmount, setWalletAmount] = useState(ZERO);
  const [depositAmount, setDepositAmount] = useState(ZERO);
  const [approveAmount, setApproveAmount] = useState(ZERO);
  const [earnedAmount, setEarnedAmount] = useState(ZERO);
  const [showConnector, setShowConnector] = useState(false);

  const [depositedInputValue, setDepositedInputValue] = useState("");
  const [withdrawInputValue, setWithdrawInputValue] = useState("");
  const [isDeposit, setIsDeposit] = useState(true);

  const { provider, currentAccount, isConnected } = useConnectorContext();
  const loadingRef = useRef(null);
  const tipRef = useRef(null);
  const interRef = useRef(null);

  let pool = GLOBAL_CONFIG.poolList[0];

  let viewWalletAmount = parseFloat(
      ethers.utils.formatUnits(walletAmount, pool.decimals),
    ),
    viewDepositAmount = parseFloat(
      ethers.utils.formatUnits(depositAmount, pool.decimals),
    ),
    viewEarnedAmount = parseFloat(
      ethers.utils.formatUnits(earnedAmount, pool.decimals),
    ),
    viewApproveAmount = parseFloat(
      ethers.utils.formatUnits(approveAmount, pool.decimals),
    );

  let showApprove =
    depositedInputValue !== "" &&
    parseFloat(depositedInputValue) > viewApproveAmount;

  async function loadUserDepositInfo(currentAccount) {
    if (ToolUtil.isAccountBlank(currentAccount)) {
      setDepositAmount(ZERO);
      setEarnedAmount(ZERO);
      return;
    }
    let ret = await ContractUtil.getUserInfo(
      pool.pid,
      currentAccount,
      pool.farmAddress,
    );
    if (ret === undefined) {
      return;
    }
    setDepositAmount(ret.staked);
    setEarnedAmount(ret.pending);
  }

  async function loadUserWalletInfo(currentAccount) {
    if (ToolUtil.isAccountBlank(currentAccount)) {
      setApproveAmount(ZERO);
      setWalletAmount(ZERO);
      return;
    }

    let ret = await ContractUtil.getTokenAllowance(
      pool.address,
      pool.farmAddress,
      currentAccount,
    );
    if (ret !== undefined) {
      setApproveAmount(ret);
    }

    ret = await ContractUtil.getTokenBalance(currentAccount, pool.address);
    if (ret !== undefined) {
      setWalletAmount(ret);
    }
  }

  async function handleApprove() {
    if (ToolUtil.isAccountBlank(currentAccount)) {
      setShowConnector(true);
      return;
    }
    let ret = await ContractUtil.detectChain(provider);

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
    let ret = await ContractUtil.detectChain(provider);
    if (!ret.status) {
      tipRef.current.tip(ret.message);
      return;
    }

    if (ToolUtil.isValueBlank(depositedInputValue)) {
      return;
    }
    let inputAmount = ethers.utils.parseUnits(
      depositedInputValue.toString(),
      pool.decimals,
    );

    if (inputAmount.gt(walletAmount)) {
      setDepositedInputValue(viewWalletAmount.toString());
      inputAmount = walletAmount;
    }

    try {
      loadingRef.current.show();
      await ContractUtil.deposit(
        pool.pid,
        pool.address,
        inputAmount,
        pool.farmAddress,
        provider,
      );
      loadUserDepositInfo(currentAccount);
      loadUserWalletInfo(currentAccount);
      setDepositedInputValue("");
    } catch (error) {
      tipRef.current.tip(error.reason || error.message);
    }
    loadingRef.current.hide();
  }

  async function handleWithdraw() {
    let ret = await ContractUtil.detectChain(provider);
    if (!ret.status) {
      tipRef.current.tip(ret.message);
      return;
    }

    if (ToolUtil.isValueBlank(withdrawInputValue)) {
      return;
    }

    let amount = ethers.utils.parseUnits(
      withdrawInputValue.toString(),
      pool.decimals,
    );

    if (amount.gt(depositAmount)) {
      setWithdrawInputValue(viewDepositAmount.toString());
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
    let ret = await ContractUtil.detectChain(provider);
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
      return ToolUtil.fixDecimal(
        value,
        fixedNum,
        viewWalletAmount,
        pool.decimals,
      );
    } else {
      return ToolUtil.fixDecimal(
        value,
        fixedNum,
        viewDepositAmount,
        pool.decimals,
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
            <p>
              Stake your $xSX in the unique Mining pools and unlock the whopping
              yield!
            </p>
          </div>
          <div className="isnstruction-panle">
            <div className="step">
              <div>
                <span>Step1</span>
                <img src={dottedImg} alt="" />
              </div>
              <div>stake in vaults & earn $xSX</div>
            </div>
            <div className="step">
              <div>
                <span>Step2</span>
                <img src={dottedImg} alt="" />
              </div>
              <div>stake $xSX in the mining pools</div>
            </div>
            <div className="step">
              <div>
                <span>Step3</span>
              </div>
              <div>Earn & enjoy the yield</div>
            </div>
          </div>
        </div>
        <div className="stake-list-wrapper">
          <div>Select pool</div>
          <div>
            <div className="pool-list">
              <div className="list-header">
                <div>Token</div>
                <div>Total Staked</div>
                <div>Daily Emission</div>
                <div>Your Staked</div>
                <div>Yield</div>
              </div>
              <div className="list-body">
                <div className="pool-item">
                  <div className="item-icon" data-name="Token">
                    <img src="/assets/coins/usdt0.svg" alt="" />
                    <span>USDT0</span>
                  </div>
                  <div data-name="Total Staked">0.00</div>
                  <div data-name="Daily Emission">$10</div>
                  <div data-name="Your Staked">0.00</div>
                  <div data-name="Yield">$0.33</div>
                </div>
                <div className="pool-item">
                  <div className="item-icon" data-name="Token">
                    <img src="/assets/coins/usde.svg" alt="" />
                    <span>USDe</span>
                  </div>
                  <div data-name="Total Staked">0.00</div>
                  <div data-name="Daily Emission">$10</div>
                  <div data-name="Your Staked">0.00</div>
                  <div data-name="Yield">$0.33</div>
                </div>
                <div className="pool-item">
                  <div className="item-icon" data-name="Token">
                    <img src="/assets/coins/weth.svg" alt="" />
                    <span>WETH</span>
                  </div>
                  <div data-name="Total Staked">0.00</div>
                  <div data-name="Daily Emission">$10</div>
                  <div data-name="Your Staked">0.00</div>
                  <div data-name="Yield">$0.33</div>
                </div>
              </div>
            </div>
            <div className="pool-operation">
              <div className="balance-panel">
                <div className="left">
                  <div>Balance</div>
                  <div className="icon-info">
                    <img src={pool.logo} alt="" />
                    <span>{ToolUtil.formatNumber(viewWalletAmount, 4)}</span>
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
                  <div
                    className={
                      viewEarnedAmount > 0
                        ? "claim-action active"
                        : "claim-action"
                    }
                    onClick={handleClaim}
                  >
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
                      <div
                        className={showApprove ? "active" : ""}
                        onClick={handleApprove}
                      >
                        Approve
                      </div>
                      <div
                        className={!showApprove ? "active" : ""}
                        onClick={handleDeposit}
                      >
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
