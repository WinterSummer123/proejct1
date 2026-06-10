import { createContext, useContext, useEffect, useRef, useState } from "react";

import ContractUtil from "../../tools/ContractUtil.js";
import Tip from "../Tip/Tip.jsx";

import { MetaMaskSDK } from "@metamask/sdk";
import CoinbaseWalletSDK from "@coinbase/wallet-sdk";
import ToolUtil from "../../tools/Tool.js";

import { DEFAULT_CHAIN } from "../../globalConfig.js";
let ConnectorContext = createContext({});

const MMSDK = new MetaMaskSDK({
  dappMetadata: {
    name: "SpringX",
    url: window.location.href,
  },
});
const coinbaseWallet = new CoinbaseWalletSDK({
  appName: "SpringX",
  appLogoUrl: "",
});

export function ConnectorContextProvider({ children }) {
  const [provider, setProvider] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentAccount, setCurrentAccount] = useState(null);
  const [currentChain, setCurrentChain] = useState(DEFAULT_CHAIN);
  let tipRef = useRef();

  function initializeInfo(_provider, accounts) {
    setProvider(_provider);
    setIsConnected(true);
    setCurrentAccount(accounts[0]);
  }

  async function browserConnect() {
    let provider = window.ethereum;
    if (provider === undefined || provider === null) {
      tipRef.current.tip("Please install MetaMask!");
      return false;
    }

    let accounts = [];
    try {
      accounts = await provider.request({ method: "eth_requestAccounts" });
      initializeInfo(provider, accounts);
      ContractUtil.detectChain(provider, currentChain);
    } catch (error) {
      tipRef.current.tip(error.message);
      setIsConnected(false);
      setCurrentAccount(null);
      return false;
    }
    return true;
  }

  async function metamaskConnect() {
    const provider = MMSDK.getProvider();
    if (provider === null) {
      tipRef.current.tip("Please install MetaMask!");
      return false;
    }
    let accounts = [];
    try {
      accounts = await provider.request({ method: "eth_requestAccounts" });
      initializeInfo(provider, accounts);
      ContractUtil.detectChain(provider, currentChain);
    } catch (error) {
      tipRef.current.tip(error.message);
      setIsConnected(false);
      setCurrentAccount(null);
      return false;
    }
    return true;
  }

  async function conibaseConnect() {
    // const coinbaseProvider = coinbaseWallet.makeWeb3Provider();
    // try {
    //   let accounts = await coinbaseProvider.request({
    //     method: "eth_requestAccounts",
    //   });
    //   initializeInfo(coinbaseProvider, accounts);
    //   ContractUtil.detectChain(coinbaseProvider);
    // } catch (error) {
    //   tipRef.current.tip(error.message);
    //   setIsConnected(false);
    //   setCurrentAccount(null);
    //   return false;
    // }
    // return true;
  }

  async function okxConnect() {
    let okxProvider = window.okxwallet;
    if (okxProvider === undefined || okxProvider === null) {
      tipRef.current.tip("Please install OKX Wallet!");
      return false;
    }
    let accounts = [];
    try {
      accounts = await okxProvider.request({
        method: "eth_requestAccounts",
      });
      initializeInfo(okxProvider, accounts);
      ContractUtil.detectChain(okxProvider, currentChain);
    } catch (error) {
      tipRef.current.tip(error.message);
      setIsConnected(false);
      setCurrentAccount(null);
      return false;
    }
    return true;
  }

  useEffect(() => {
    async function detectIsRequestAccount() {
      let accounts;
      accounts = await window.ethereum?.request({
        method: "eth_accounts",
      });
      if (accounts?.length > 0) {
        initializeInfo(window.ethereum, accounts);
        return;
      }

      const provider = MMSDK.getProvider();
      if (provider !== undefined) {
        try {
          accounts = await provider.request({
            method: "eth_accounts",
          });
        } catch (error) {}
        if (accounts?.length > 0) {
          initializeInfo(provider, accounts);
          return;
        }
      }

      if (window.okxwallet !== undefined) {
        accounts = await window.okxwallet.request({
          method: "eth_accounts",
        });
        if (accounts?.length > 0) {
          initializeInfo(window.okxwallet, accounts);
          return;
        }
      }

      try {
        const coinbaseProvider = coinbaseWallet.makeWeb3Provider();
        accounts = await coinbaseProvider.request({
          method: "eth_accounts",
        });
        if (accounts?.length > 0) {
          initializeInfo(coinbaseProvider, accounts);
          return;
        }
      } catch (error) {}
    }
    detectIsRequestAccount();
    let chain = ToolUtil.load("currentChain");

    if (chain !== "plasma" && chain !== "monad") {
      chain = DEFAULT_CHAIN;
    }
    setCurrentChain(chain);
  }, []);

  function changeChain(chain) {
    setCurrentChain(chain);
    ToolUtil.save("currentChain", chain);
    // window.location.reload();
  }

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

  return (
    <ConnectorContext.Provider
      value={{
        metamaskConnect,
        conibaseConnect,
        browserConnect,
        okxConnect,
        changeChain,
        provider,
        isConnected,
        currentAccount,
        currentChain,
      }}
    >
      {children}
      <Tip ref={tipRef} />
    </ConnectorContext.Provider>
  );
}

export function useConnectorContext() {
  let context = useContext(ConnectorContext);

  return context;
}
