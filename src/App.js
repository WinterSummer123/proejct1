import { useLocation, useRoutes } from "react-router-dom";
import "./App.css";
import router from "./router";
import { ConnectorContextProvider } from "./componet/Connector/useProviderContext";
import { WalletContextDetector } from "./componet/Connector/useWalletContext";
import ProejctProvider from "./componet/ProjectProvider";
import { useEffect } from "react";

function App() {
  let routes = useRoutes(router);
  let { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <ProejctProvider>
      <WalletContextDetector>
        <ConnectorContextProvider>
          <div className="springX">{routes}</div>
        </ConnectorContextProvider>
      </WalletContextDetector>
    </ProejctProvider>
  );
}

export default App;
