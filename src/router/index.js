import Home from "../home/Home";
import Operation from "../operation/Operation";
import Vault from "../vault/Vault";
import Stake from "../stake/Stake";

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
    path: "/stake",
    element: <Stake />,
  },
  {
    path: "/",
    element: <Home />,
  },
];

export default router;
