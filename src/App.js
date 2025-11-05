import { useRoutes } from "react-router-dom";
import "./App.css";
import router from "./router";
import { ConnectorContextProvider } from "./componet/Connector/useProviderContext";
import ProejctProvider from "./componet/ProjectProvider";

function App() {
  let routes = useRoutes(router);
  return (
    <ProejctProvider>
      <ConnectorContextProvider>
        <div className="springX">{routes}</div>
      </ConnectorContextProvider>
    </ProejctProvider>
  );
}

export default App;
