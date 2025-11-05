import Home from "../home/Home";
import Operation from "../operation/Operation";
import Vault from "../vault/Vault";

const router = [
  {
    path: "/home",
    element: <Home />,
  },
  // {
  //   path: "/farm",
  //   element: <Farm />,
  // },
  {
    path: "/vault",
    element: <Vault />,
  },
  {
    path: "/vault/:farmAddress/:coinAddress",
    element: <Operation />,
  },
  {
    path: "/",
    element: <Home />,
  },
];

export default router;
