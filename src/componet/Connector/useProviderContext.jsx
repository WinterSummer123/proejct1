import { createContext, useContext, useEffect, useRef, useState } from "react";

import Tip from "../Tip/Tip.jsx";
import ToolUtil from "../../tools/Tool.js";

import { DEFAULT_CHAIN } from "../../globalConfig.js";
import { useWalletConnector } from "./useWalletContext.jsx";
let ConnectorContext = createContext({});

export function ConnectorContextProvider({ children }) {
  const [provider, setProvider] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentAccount, setCurrentAccount] = useState(null);
  const [currentChain, setCurrentChain] = useState(DEFAULT_CHAIN);
  const wallets = useWalletConnector();
  let tipRef = useRef();

  function changeChain(chain) {
    setCurrentChain(chain);
    ToolUtil.save("currentChain", chain);
  }

  async function recoverAccount(wallets) {
    for (const wallet of wallets) {
      let _currentProvider = wallet.provider,
        _currentAccount = null;

      const accounts = await _currentProvider?.request({
        method: "eth_accounts",
      });

      if (accounts?.length === 0) {
        continue;
      }
      _currentAccount = accounts[0];

      setProvider(_currentProvider);
      setCurrentAccount(_currentAccount);
      setIsConnected(true);
      return true;
    }
  }

  useEffect(() => {
    if (wallets.length === 0) {
      return;
    }
    if (provider !== null) {
      return;
    }

    recoverAccount(wallets);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallets]);

  useEffect(() => {
    function handleAccountsChanged(accounts) {
      if (accounts.length === 0) {
        setIsConnected(false);
        setCurrentAccount(null);
        return;
      }
      setIsConnected(true);
      setCurrentAccount(accounts[0]);
    }
    function handleChainChanged() {
      window.location.reload();
    }

    provider?.on("accountsChanged", handleAccountsChanged);
    provider?.on("chainChanged", handleChainChanged);

    return () => {
      provider?.removeListener("accountsChanged", handleAccountsChanged);
      provider?.removeListener("chainChanged", handleChainChanged);
    };
  }, [provider]);

  let value = {
    provider,
    isConnected,
    currentAccount,
    currentChain,
    changeChain,
    walletConnect: (provider, currentAccount) => {
      setProvider(provider);
      setCurrentAccount(currentAccount);
      setIsConnected(true);
    },
  };

  return (
    <ConnectorContext.Provider value={value}>
      {children}
      <Tip ref={tipRef} />
    </ConnectorContext.Provider>
  );
}

export function useConnectorContext() {
  let context = useContext(ConnectorContext);

  return context;
}
