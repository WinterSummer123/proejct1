import React from "react";

import "./bottom.scss";
import { useLocation, useNavigate } from "react-router-dom";
import ToolUtil from "../../tools/Tool";
import {
  DISCORD_LINK,
  MEDIUM_LINK,
  TG_LINK,
  TWITTER_LINK,
} from "../../globalConfig";

export default function Bottom() {
  const nav = useNavigate();
  const { pathname } = useLocation();

  function onMediaClick(link) {
    if (!ToolUtil.isValueBlank(link)) {
      window.open(link, "_open");
    }
  }

  return (
    <div id="bottom">
      <div>
        <div className="logo-info">
          <img src="/assets/logo.png" alt="" />
          <span>SpringX</span>
        </div>
      </div>
      <div>
        <div className="nav-box">
          <span
            className={pathname === "/" || pathname === "/Home" ? "active" : ""}
            onClick={() => {
              nav("/Home");
            }}
          >
            Home
          </span>
          <span
            className={pathname.toLowerCase() === "/vault" ? "active" : ""}
            onClick={() => {
              nav("/Vault");
            }}
          >
            Vault
          </span>
          <span
            className={pathname.toLowerCase() === "/farm" ? "active" : ""}
            onClick={() => {
              nav("/Farm");
            }}
          >
            Farm
          </span>
          <span
            className={pathname.toLowerCase() === "/stake" ? "active" : ""}
            onClick={() => {
              nav("/Stake");
            }}
          >
            Stake
          </span>
          <span>Docs</span>
        </div>
        <div className="mobile-media-box">
          <div
            onClick={() => {
              onMediaClick(TWITTER_LINK);
            }}
          >
            <img src="/assets/media/twitter.png" alt="" />
          </div>
          <div
            onClick={() => {
              onMediaClick(DISCORD_LINK);
            }}
          >
            <img src="/assets/media/discord.png" alt="" />
          </div>
          <div
            onClick={() => {
              onMediaClick(TG_LINK);
            }}
          >
            <img src="/assets/media/telegram.png" alt="" />
          </div>
          <div
            onClick={() => {
              onMediaClick(MEDIUM_LINK);
            }}
          >
            <img src="/assets/media/medium.png" alt="" />
          </div>
        </div>
      </div>
    </div>
  );
}
