import { ethers } from "ethers";
import globalConfig from "../globalConfig.js";
import { ERC20_ABI, FARM_ABI, LP_ABI } from "./abi";

const MAX_VALUE = "0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";

export default class ContractUtil {
  static PROVIDER_ARRAY = {};

  static getJsonRpcProvider(chain) {
    if (this.PROVIDER_ARRAY[chain] !== undefined) {
      return this.PROVIDER_ARRAY[chain][Math.floor(Math.random() * 10) % globalConfig[chain].rpcList.length];
    }
    this.PROVIDER_ARRAY[chain] = [];

    for (const rpcURL of globalConfig[chain].rpcList) {
      this.PROVIDER_ARRAY[chain].push(new ethers.providers.JsonRpcProvider(rpcURL));
    }

    return this.PROVIDER_ARRAY[chain][Math.floor(Math.random() * 10) % globalConfig[chain].rpcList.length];
  }
  static async getChainId(provider) {
    let chainId = await provider.request({
      method: "eth_chainId",
    });
    return chainId;
  }

  static async switchChain(provider, chain) {
    try {
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: globalConfig[chain].chainId }],
      });
      return {
        status: true,
      };
    } catch (error) {
      return {
        status: false,
        error,
      };
    }
  }

  static async addChain(provider, chain) {
    try {
      await provider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: globalConfig[chain].chainId,
            chainName: globalConfig[chain].chainName,
            rpcUrls: [globalConfig[chain].rpcList[0]],
            nativeCurrency: globalConfig[chain].nativeCurrency,
          },
        ],
      });
      return {
        status: true,
      };
    } catch (error) {
      return {
        status: false,
        error,
      };
    }
  }

  static async detectChain(provider, chain) {
    let chainId = await this.getChainId(provider);
    if (parseInt(chainId) === parseInt(globalConfig[chain].chainId)) {
      return { status: true };
    }

    let ret = await this.switchChain(provider, chain);

    if (ret.status === false && ret?.error?.message !== "User rejected the request.") {
      ret = await this.addChain(provider, chain);
      if (ret.status) {
        window.location.reload();
        return { status: true };
      } else {
        return {
          status: false,
          message: ret?.error?.message,
        };
      }
    } else {
      return {
        status: ret.status,
        message: ret?.error?.message,
      };
    }
  }

  static async getLpInfos(addresses, chain) {
    let provider = this.getJsonRpcProvider(chain);
    let promiseArray = [];
    addresses.forEach((address) => {
      let contract = new ethers.Contract(address, LP_ABI, provider);
      promiseArray.push(contract.callStatic["totalSupply"]());
      promiseArray.push(contract.callStatic["getReserves"]());
    });
    return Promise.all(promiseArray);
  }

  static async getTokenBalance(account, token, chain) {
    try {
      let provider = this.getJsonRpcProvider(chain);
      if (token.toLowerCase() === "0x0000000000000000000000000000000000000000".toLocaleLowerCase()) {
        return await provider.getBalance(account);
      } else {
        let contract = new ethers.Contract(token, ERC20_ABI, provider);
        return await contract.balanceOf(account);
      }
    } catch (error) {
      console.log(JSON.stringify(error));
      return undefined;
    }
  }

  static async getV3LpSlot0(lpAddress, chain) {
    try {
      let provider = this.getJsonRpcProvider(chain);
      const tokenContract = new ethers.Contract(lpAddress, LP_ABI, provider);
      const { sqrtPriceX96 } = await tokenContract.safelyGetStateOfAMM();
      return sqrtPriceX96;
    } catch (error) {
      console.log(JSON.stringify(error));
      return undefined;
    }
  }

  static async getTokenAllowance(token, target, account, chain) {
    try {
      if (token.toLowerCase() === "0x0000000000000000000000000000000000000000".toLocaleLowerCase()) {
        return MAX_VALUE;
      } else {
        let provider = this.getJsonRpcProvider(chain);
        const tokenContract = new ethers.Contract(token, ERC20_ABI, provider);
        const amountWei = await tokenContract.allowance(account, target);
        return amountWei;
      }
    } catch (error) {
      console.log(JSON.stringify(error));
      return undefined;
    }
  }

  static async getPoolTotalTvl(farmAddress, chain) {
    try {
      let provider = this.getJsonRpcProvider(chain);
      const contract = new ethers.Contract(farmAddress, FARM_ABI, provider);
      const poolTvls = await contract.getPoolTotalTvl();
      return poolTvls;
    } catch (error) {
      console.log(JSON.stringify(error));
      return undefined;
    }
  }

  static async getUserInfo(pid, account, farmAddress, chain) {
    try {
      let provider = this.getJsonRpcProvider(chain);
      const contract = new ethers.Contract(farmAddress, FARM_ABI, provider);
      return await contract.getUserInfo(pid, account);
    } catch (error) {
      console.log(pid, account, farmAddress);
      console.log(JSON.stringify(error));
      return undefined;
    }
  }

  static async getDeposited(pid, account, farmAddress, chain) {
    try {
      let provider = this.getJsonRpcProvider(chain);
      const contract = new ethers.Contract(farmAddress, FARM_ABI, provider);
      let [stakedWei] = await contract.getUserInfo(pid, account);
      return stakedWei;
    } catch (error) {
      console.log(JSON.stringify(error));
      return undefined;
    }
  }

  static async waitForTransaction(tx, provider) {
    provider = new ethers.providers.Web3Provider(provider);
    return await provider.waitForTransaction(tx.hash);
  }

  static async approveToken(token, target, provider) {
    provider = new ethers.providers.Web3Provider(provider);
    const tokenContract = new ethers.Contract(token, ERC20_ABI, provider.getSigner());
    let tx = await tokenContract.approve(target, MAX_VALUE);
    await provider.waitForTransaction(tx.hash);
    return tx;
  }

  static async harvest(pid, farmAddress, provider) {
    provider = new ethers.providers.Web3Provider(provider);
    const contract = new ethers.Contract(farmAddress, FARM_ABI, provider.getSigner());
    let tx = await contract.harvest(pid);
    await provider.waitForTransaction(tx.hash);
    return tx;
  }

  static async deposit(pid, tokenAddress, amount, farmAddress, provider) {
    provider = new ethers.providers.Web3Provider(provider);
    const contract = new ethers.Contract(farmAddress, FARM_ABI, provider.getSigner());

    let tx;
    if (tokenAddress.toLowerCase() === "0x0000000000000000000000000000000000000000".toLocaleLowerCase()) {
      tx = await contract.deposit(pid, 0, { value: amount.toString() });
    } else {
      tx = await contract.deposit(pid, amount);
    }
    await provider.waitForTransaction(tx.hash);
    return tx;
  }

  static async withdraw(pid, amount, farmAddress, provider) {
    provider = new ethers.providers.Web3Provider(provider);
    const contract = new ethers.Contract(farmAddress, FARM_ABI, provider.getSigner());
    let tx = await contract.withdraw(pid, amount);
    await provider.waitForTransaction(tx.hash);
    return tx;
  }
}
