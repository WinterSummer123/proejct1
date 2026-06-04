import { useContext, useEffect, useRef, useState } from "react";
import { createContext } from "react";
import Starter from "../tools/start";

let ProjectContext = createContext({ loaded: true });

export function useProjectContext() {
  return useContext(ProjectContext);
}

export default function ProejctProvider({ children }) {
  const [value, setValue] = useState({ loaded: false });

  const intervalRef = useRef(null);

  async function refresh(chain) {
    try {
      let data = await Starter.start();
      if (process.env.NODE_ENV === "development") {
        console.log(data);
      }

      setValue({
        dataInfo: { ...data },
        loaded: true,
        refresh,
      });
    } catch (error) {
      console.log(error);
    }
  }

  useEffect(() => {
    refresh();
    intervalRef.current = setInterval(() => {
      refresh();
    }, 300000);

    return () => {
      clearInterval(intervalRef.current);
    };
  }, []);

  return <ProjectContext.Provider value={{ ...value }}>{children}</ProjectContext.Provider>;
}
