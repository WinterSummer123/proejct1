import React, { useState } from "react";

import "./header.scss";
import { useLocation, useNavigate } from "react-router-dom";
import toggleImg from "./toggle.svg";
import closeImg from "./close.svg";
import arrowImg from "./arrow.svg";
import ConnectorPanel, { ChainPanel, plasmaImg, monadImg } from "../Connector/ConnectorPanel";
import { useConnectorContext } from "../Connector/useProviderContext";
import ToolUtil from "../../tools/Tool";
import { DOCS_LINK } from "../../globalConfig";

export default function Header() {
  const [showChain, setShowChain] = useState(false);
  const [showConnector, setShowConnector] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const { currentAccount, currentChain, changeChain } = useConnectorContext();
  const nav = useNavigate();
  const { pathname } = useLocation();

  let chainImg;
  if (currentChain === "plasma") {
    chainImg = plasmaImg;
  } else if (currentChain === "monad") {
    chainImg = monadImg;
  }

  function handleChangeChain(chain) {
    changeChain(chain);
    if (pathname.toLowerCase().startsWith("/vault")) {
      nav("/vault");
    }
  }

  return (
    <>
      <div id="header">
        <div className="logo-info">
          <img src="/assets/logo.png" alt="" />
          <span>SpringX</span>
        </div>
        <div className="nav-info">
          <div className="nav-wrapper">
            <span
              className={pathname === "/" || pathname === "/Home" ? "active" : ""}
              onClick={() => {
                nav("/Home");
              }}
            >
              Home
            </span>
            <span
              className={pathname.toLowerCase().startsWith("/vault") ? "active" : ""}
              onClick={() => {
                nav("/Vault");
              }}
            >
              Vault
            </span>
            <span style={{ cursor: "not-allowed", color: "rgba(255,255,255,0.5)" }} onClick={() => {}}>
              Farm
            </span>
            <span
              className={pathname.toLowerCase().startsWith("/stake") ? "active" : ""}
              onClick={() => {
                nav("/Stake");
              }}
            >
              Stake
            </span>
            <span
              onClick={() => {
                window.open(DOCS_LINK, "_open");
              }}
            >
              Docs
            </span>
            <span
              onClick={() => {
                window.open("https://symbiosis.finance/", "_open");
              }}
            >
              Bridge
            </span>
          </div>
          {pathname === "/Home" || pathname === "/" ? (
            <div
              className="launch-button"
              onClick={() => {
                nav("/Vault");
              }}
            >
              Launch APP
            </div>
          ) : (
            <>
              <div
                className="chain-button"
                onClick={() => {
                  setShowChain(true);
                }}
              >
                <img src={chainImg} alt="" />
                <img src={arrowImg} alt="" />
              </div>
              {ToolUtil.isAccountBlank(currentAccount) ? (
                <div
                  className="action-button"
                  onClick={() => {
                    setShowConnector(true);
                  }}
                >
                  Connect Wallet
                </div>
              ) : (
                <div className="action-button">{currentAccount.slice(0, 6) + "..." + currentAccount.slice(-5)}</div>
              )}
            </>
          )}
        </div>
        <div
          className="mobile-toggle"
          onClick={() => {
            setShowMobileNav(true);
          }}
        >
          <img src={toggleImg} alt="" />
        </div>
        {showMobileNav && (
          <div className="mobile-nav">
            <div className="mobile-header">
              <div></div>
              <img
                src={closeImg}
                alt=""
                onClick={() => {
                  setShowMobileNav(false);
                }}
              />
            </div>
            <div className="mobile-nav-list">
              <div
                className={pathname === "/" || pathname.toLowerCase() === "/home" ? "active" : ""}
                onClick={() => {
                  nav("/Home");
                }}
              >
                Home
              </div>
              <div
                className={pathname.toLowerCase().startsWith("/vault") ? "active" : ""}
                onClick={() => {
                  nav("/Vault");
                }}
              >
                Vault
              </div>
              <div style={{ cursor: "not-allowed", color: "rgba(255,255,255,0.2)" }} onClick={() => {}}>
                Farm
              </div>
              <div
                className={pathname.toLowerCase().startsWith("/stake") ? "active" : ""}
                onClick={() => {
                  nav("/Stake");
                }}
              >
                Stake
              </div>
              <div>Docs</div>
            </div>
            {ToolUtil.isAccountBlank(currentAccount) ? (
              <div
                className="action-button"
                onClick={() => {
                  setShowConnector(true);
                }}
              >
                Connect Wallet
              </div>
            ) : (
              <div className="action-button">{currentAccount.slice(0, 6) + "..." + currentAccount.slice(-5)}</div>
            )}
            <div className="mobile-chain-toggle">
              <div
                className={currentChain === "plasma" ? "active" : ""}
                onClick={() => {
                  handleChangeChain("plasma");
                }}
              >
                <img src={plasmaImg} alt="" />
              </div>
              <div
                className={currentChain === "plasma" ? "" : "active"}
                onClick={() => {
                  handleChangeChain("monad");
                }}
              >
                <img src={monadImg} alt="" />
              </div>
            </div>
          </div>
        )}
      </div>
      {showConnector && (
        <ConnectorPanel
          closeCallback={() => {
            setShowConnector(false);
          }}
        />
      )}
      {showChain && (
        <ChainPanel
          closeCallback={() => {
            setShowChain(false);
          }}
          changeChain={handleChangeChain}
        />
      )}
    </>
  );
}
