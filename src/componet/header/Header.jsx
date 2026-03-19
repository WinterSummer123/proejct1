import React, { useState } from "react";

import "./header.scss";
import { useLocation, useNavigate } from "react-router-dom";
import toggleImg from "./toggle.svg";
import closeImg from "./close.svg";
import ConnectorPanel from "../Connector/ConnectorPanel";
import { useConnectorContext } from "../Connector/useProviderContext";
import ToolUtil from "../../tools/Tool";

export default function Header() {
  const [showConnector, setShowConnector] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const { currentAccount } = useConnectorContext();
  const nav = useNavigate();
  const { pathname } = useLocation();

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
              className={
                pathname === "/" || pathname === "/Home" ? "active" : ""
              }
              onClick={() => {
                nav("/Home");
              }}
            >
              Home
            </span>
            <span
              className={
                pathname.toLowerCase().startsWith("/vault") ? "active" : ""
              }
              onClick={() => {
                nav("/Vault");
              }}
            >
              Vault
            </span>
            <span
              className={
                pathname.toLowerCase().startsWith("/farm") ? "active" : ""
              }
              onClick={() => {
                nav("/Farm");
              }}
            >
              Farm
            </span>
            <span
              className={
                pathname.toLowerCase().startsWith("/stake") ? "active" : ""
              }
              onClick={() => {
                nav("/Stake");
              }}
            >
              Stake
            </span>
            <span>Docs</span>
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
                <div className="action-button">
                  {currentAccount.slice(0, 6) +
                    "..." +
                    currentAccount.slice(-5)}
                </div>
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
                className={
                  pathname === "/" || pathname.toLowerCase() === "/home"
                    ? "active"
                    : ""
                }
                onClick={() => {
                  nav("/Home");
                }}
              >
                Home
              </div>
              <div
                className={
                  pathname.toLowerCase().startsWith("/vault") ? "active" : ""
                }
                onClick={() => {
                  nav("/Vault");
                }}
              >
                Vault
              </div>
              <div
                className={
                  pathname.toLowerCase().startsWith("/farm") ? "active" : ""
                }
                onClick={() => {
                  nav("/Farm");
                }}
              >
                Farm
              </div>
              <div
                className={
                  pathname.toLowerCase().startsWith("/stake") ? "active" : ""
                }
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
              <div className="action-button">
                {currentAccount.slice(0, 6) + "..." + currentAccount.slice(-5)}
              </div>
            )}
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
    </>
  );
}
