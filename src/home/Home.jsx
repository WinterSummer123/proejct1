import React, { useEffect, useRef, useState } from "react";
import "./home.scss";

import Header from "../componet/header/Header";
import Bottom from "../componet/bottom/Bottom";
import { useNavigate } from "react-router-dom";
import { useProjectContext } from "../componet/ProjectProvider";
import GLOBAL_CONFIG from "../globalConfig";
import { DISCORD_LINK, TWITTER_LINK } from "../globalConfig";
import ToolUtil from "../tools/Tool";

export default function Home() {
  const [featureStep, setFeatureStep] = useState(0);
  let project = useProjectContext();
  const nav = useNavigate();
  const interRef = useRef(null);

  let poolsInfo = Object.keys(GLOBAL_CONFIG).flatMap((chain) => {
    return GLOBAL_CONFIG[chain].poolList;
  });

  let viewTvl = "$0";
  if (project.loaded) {
    poolsInfo = Object.keys(project.dataInfo).flatMap((chain) => {
      return GLOBAL_CONFIG[chain].poolList;
    });
    viewTvl = Object.keys(project.dataInfo).reduce((prev, chain) => {
      return prev + project.dataInfo[chain].totalTvl;
    }, 0);
    viewTvl = ToolUtil.formatPrice(viewTvl);
  }

  useEffect(() => {
    interRef.current = setInterval(() => {
      setFeatureStep((i) => {
        return (i + 1) % 3;
      });
    }, 1000 * 18);
    return () => {
      clearInterval(interRef.current);
    };
  }, []);

  function onStakeClick(pool) {
    if (pool.isLp) {
      nav(`/Farm/${pool.farmAddress}/${pool.address}`);
    } else {
      nav(`/Vault/${pool.farmAddress}/${pool.address}`);
    }
  }

  function onMediaClick(link) {
    if (!ToolUtil.isValueBlank(link)) {
      window.open(link, "_open");
    }
  }

  return (
    <div id="home">
      <div className="home-main">
        <Header />
        <div className="main-box">
          <div className="left">
            <div>
              Specialized <span>Yield Optimization</span> on Plasma
            </div>
            <div>
              SpringX is a next-generation Plasma-native yield aggregator, utilizing battle-tested strategies to
              generate sustainable passive yield.
            </div>
            <div
              className="action-btn"
              onClick={() => {
                nav("/Vault");
              }}
            >
              Launch App
            </div>
          </div>
          <div className="right"></div>
        </div>
        <div className="tvl-audit-box">
          <div>
            <div>Total Value Locked</div>
            <div>
              <img src="/assets/home/wallet.png" alt="" />
              <span>{viewTvl}</span>
            </div>
          </div>
          <div
            onClick={() => {
              onMediaClick(
                "https://github.com/shieldify-security/audits-portfolio/blob/main/reports/SpringX-Security-Review.pdf",
              );
            }}
          >
            <div>Audited by</div>
            <div>
              <img src="/assets/home/audit-logo.svg" alt="" />
              <span>shieldify</span>
            </div>
          </div>
        </div>
      </div>
      <div className="partners-box">
        <div className="sub-text">Empowering the future</div>
        <div className="main-text">Investors & Partners</div>
        <div className="sub-text">
          List of investors & integration partners that make Krystal tick. Together we build a better decentralized
          world.
        </div>
        <div className="partner-item-wrapper">
          <div>
            <img src="/assets/home/partner1.png" alt="" />
          </div>
          <div>
            <img src="/assets/home/partner1.png" alt="" />
          </div>
          <div>
            <img src="/assets/home/partner1.png" alt="" />
          </div>
          <div>
            <img src="/assets/home/partner1.png" alt="" />
          </div>
        </div>
      </div>
      <div className={`features-box feature-bg-${featureStep}`}>
        <div className="back-pic-0"></div>
        <div className="back-pic-1"></div>
        <div className="back-pic-2"></div>
        <div className="title">Features</div>
        <div className="features-content">
          <div className="left">
            <div className="summary">
              <p>Seamless Asset Automation And Aggregation</p>
              <p>Deposit on Plasma via SpringX and unlock more benefits.</p>
            </div>
            <div className="feature-item feature-item0">
              <div>Professional</div>
              <div>
                SpringX employs distinct and meticulously-designed strategies in the field of yield farming. Years of
                expertise are dedicated to increase exposure to profits. 100% of your assets are utilized in signature
                lending and other protocols.
              </div>
              <div>
                <p></p>
              </div>
            </div>
            <div className="feature-item feature-item1">
              <div>User-Centered</div>
              <div>
                Users' experiences are prioritized. At SpringX, you are entitled to free withdrawal at any time and zero
                performance fees charged. Your engagement in a vibrant and active community is cherished. Our Mods
                respond to your questions ASAP.
              </div>
              <div>
                <p></p>
              </div>
            </div>
            <div className="feature-item feature-item2">
              <div>Minimum-Risk</div>
              <div>
                Your assets never leave your wallet while SpringX smart contracts enable earning automatically.
                Transactions are secured by multiple safeguarding measures, shielding against malicious actors and fund
                misappropriation.
              </div>
              <div>
                <p></p>
              </div>
            </div>
          </div>
          <div className="right">
            <img className="feature-img-0" src="/assets/home/mobile-feature0.png" alt="" />
            <img className="feature-img-1" src="/assets/home/mobile-feature1.png" alt="" />
            <img className="feature-img-2" src="/assets/home/mobile-feature2.png" alt="" />
          </div>
        </div>
      </div>
      <div className="passion-box">
        <p>Your passive asset will earn for you.</p>
        <p>Earn More, With Easy.</p>
        <p>
          SpringX maximizes the yield through efficient Auto-liquidity Management, seizing every earning opportunity on
          Plasma.
        </p>
      </div>
      <div className="vault-nav-box">
        <div className="slider-wrapper">
          {poolsInfo.map((item, index) => {
            return (
              <div className="vault-nav-item" key={index}>
                <div>
                  <img src={item.logo} alt="" />
                  <div>
                    <p>{item.tokenName}</p>
                    <p>
                      <span>TVL</span>
                      <span>{ToolUtil.formatPrice(item.tvl)}</span>
                    </p>
                  </div>
                </div>
                <div>
                  <span>APR up to</span>
                  <span>{ToolUtil.formatPercentage(item.poolApr + item.boostApr + item.reinvestmentApr)}</span>
                </div>
                <div>
                  <p>Earn trading fees + Harvest rewards</p>
                  <div
                    onClick={() => {
                      onStakeClick(item);
                    }}
                  >
                    Stake Now
                  </div>
                </div>
              </div>
            );
          })}
          {poolsInfo.map((item, index) => {
            return (
              <div className="vault-nav-item" key={index}>
                <div>
                  <img src={item.logo} alt="" />
                  <div>
                    <p>{item.tokenName}</p>
                    <p>
                      <span>TVL</span>
                      <span>{ToolUtil.formatPrice(item.tvl)}</span>
                    </p>
                  </div>
                </div>
                <div>
                  <span>APR up to</span>
                  <span>{ToolUtil.formatPercentage(item.poolApr + item.boostApr + item.reinvestmentApr)}</span>
                </div>
                <div>
                  <p>Earn trading fees + Harvest rewards</p>
                  <div
                    onClick={() => {
                      onStakeClick(item);
                    }}
                  >
                    Stake Now
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="soar-step-box">
        <div className="left">
          <img src="/assets/home/soar.png" alt="" />
        </div>
        <div className="right">
          <div className="summary">
            <p>How does Springx work</p>
            <p>Soar with SpringX in simple steps</p>
            <p>Enjoy boosted yield with your stablecoins and bluechip assets.</p>
          </div>
          <div className="step-item">
            <p>Step 1</p>
            <p>Deposit in SpringX vaults.</p>
          </div>
          <div className="step-item">
            <p>Step 2</p>
            <p>SpringX aggregates your assets in interest-bearing protocols.</p>
          </div>
          <div className="step-item">
            <p>Step 3</p>
            <p>SpringX manages the yields generated.</p>
          </div>
          <div className="step-item">
            <p>Step 4</p>
            <p>The boosted yields become harvestable.</p>
          </div>
          <div className="step-item">
            <p>Step 5</p>
            <p>Harvest the yields.</p>
          </div>
        </div>
      </div>
      <div className="media-box">
        <p>Unlock the boosted yield with us</p>
        <p>
          SpringX optimizes the liquidity profitability supported by layered structures, ensuring the ultimate earning
          experience on Plasma.
        </p>
        <div>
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
        </div>
      </div>
      <div className="bar"></div>
      <Bottom />
    </div>
  );
}
