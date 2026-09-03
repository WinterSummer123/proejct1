import "./connectorPanel.scss";
import closeImg from "./close.svg";
import walletImg from "./wallet.svg";
import monadImg from "./monad.webp";
import plasmaImg from "./plasma.webp";

import { useConnectorContext } from "./useProviderContext";
import { useWalletConnector } from "./useWalletContext";

export default function ConnectorPanel(props) {
  const { closeCallback } = props;
  let wallets = useWalletConnector();
  const { walletConnect } = useConnectorContext();

  function handleClose(e) {
    e.stopPropagation();
    closeCallback();
  }

  async function handleWalletItemClick(provider) {
    if (!provider) {
      return;
    }

    try {
      let accounts = await provider.request({
        method: "eth_requestAccounts",
        params: [],
      });
      walletConnect(provider, accounts[0]);
      closeCallback();
    } catch (error) {
      console.log(error);
    }
  }

  return (
    <div className="connectorPanel">
      <div className="panel">
        <div className="title">
          <span>Connector</span>
          <img src={closeImg} alt="" onClick={handleClose} />
        </div>
        <div className="content">
          {wallets.map(({ info, provider }) => {
            return (
              <div
                key={info.uuid}
                className="wallet"
                onClick={() => {
                  handleWalletItemClick(provider);
                }}
              >
                <div className="img">
                  <img src={info.icon} alt="" />
                </div>
                <span>{info.name}</span>
              </div>
            );
          })}
          <div
            className="wallet"
            onClick={() => {
              handleWalletItemClick(window.ethereum);
            }}
          >
            <div className="img">
              <img src={walletImg} alt="" />
            </div>
            <span>Injected</span>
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
