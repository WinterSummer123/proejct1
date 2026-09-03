import { createContext, useState, useEffect, useContext } from "react";

const WalletContext = createContext([]);

export function WalletContextDetector({ children }) {
  const [wallets, setWallets] = useState([]);

  useEffect(() => {
    function handleAnnounceProvider(eventData) {
      if (eventData.detail?.info && eventData.detail?.provider) {
        setWallets((prevWallets) => {
          const alreadyExists = prevWallets.find((wallet) => wallet.info.uuid === eventData.detail.info.uuid);
          return alreadyExists ? prevWallets : [...prevWallets, eventData.detail];
        });
      }
    }

    window.addEventListener("eip6963:announceProvider", handleAnnounceProvider);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    return () => {
      window.removeEventListener("eip6963:announceProvider", handleAnnounceProvider);
    };
  }, []);

  return <WalletContext.Provider value={wallets}>{children}</WalletContext.Provider>;
}

export function useWalletConnector() {
  return useContext(WalletContext);
}
