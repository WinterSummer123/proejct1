import React from "react";
import "./connectorPanel.scss";
import closeImg from "./close.svg";
import coinbaseImg from "./coinbase.svg";
import metamaskImg from "./metamask.svg";
import walletImg from "./wallet.svg";
import okxImg from "./okx.svg";
import monadImg from "./monad.webp";
import plasmaImg from "./plasma.webp";

import { useConnectorContext } from "./useProviderContext";

export default function ConnectorPanel(props) {
  const { closeCallback } = props;
  const { metamaskConnect, conibaseConnect, browserConnect, okxConnect } = useConnectorContext();

  async function onMetamaskClick() {
    let ret = await metamaskConnect();
    if (ret) {
      closeCallback();
    }
  }

  async function onCoinbaseClick() {
    let ret = await conibaseConnect();
    if (ret) {
      closeCallback();
    }
  }

  async function onOkxWalletClick() {
    let ret = await okxConnect();
    if (ret) {
      closeCallback();
    }
  }

  async function onBrowserWalletClick() {
    let ret = await browserConnect();
    if (ret) {
      closeCallback();
    }
  }

  function handleClose(e) {
    e.stopPropagation();
    closeCallback();
  }

  return (
    <div className="connectorPanel">
      <div className="panel">
        <div className="title">
          <span>Connector</span>
          <img src={closeImg} alt="" onClick={handleClose} />
        </div>
        <div className="content">
          <div className="wallet" onClick={onBrowserWalletClick}>
            <div className="img">
              <img src={walletImg} alt="" />
            </div>
            <span>Browser Wallet</span>
          </div>
          <div className="wallet" onClick={onMetamaskClick}>
            <img src={metamaskImg} alt="" />
            <span>Metamask Wallet</span>
          </div>
          <div className="wallet" onClick={onCoinbaseClick}>
            <img src={coinbaseImg} alt="" />
            <span>Coinbase Wallet</span>
          </div>
          <div className="wallet" onClick={onOkxWalletClick}>
            <img src={okxImg} alt="" />
            <span>OKX Wallet</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChainPanel(props) {
  const { closeCallback, changeChain } = props;

  function handleClose(e) {
    e.stopPropagation();
    closeCallback();
  }

  return (
    <div className="chainPanel">
      <div className="panel">
        <div className="title">
          <span>Select Chain</span>
          <img src={closeImg} alt="" onClick={handleClose} />
        </div>
        <div className="content">
          <div
            className="item"
            onClick={() => {
              changeChain("plasma");
              closeCallback();
            }}
          >
            <img src={plasmaImg} alt="" />
            <span>Plasma</span>
          </div>
          <div
            className="item"
            onClick={() => {
              changeChain("monad");
              closeCallback();
            }}
          >
            <img src={monadImg} alt="" />
            <span>Monad</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export { monadImg, plasmaImg, ChainPanel };
