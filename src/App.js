import { useLocation, useRoutes } from "react-router-dom";
import "./App.css";
import router from "./router";
import { ConnectorContextProvider } from "./componet/Connector/useProviderContext";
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
      <ConnectorContextProvider>
        <div className="springX">{routes}</div>
      </ConnectorContextProvider>
    </ProejctProvider>
  );
}

export default App;
