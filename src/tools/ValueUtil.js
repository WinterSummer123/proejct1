import axios from "axios";
import { PRICE_API } from "../globalConfig.js";
import ContractUtil from "./ContractUtil";
import ToolUtil from "./Tool";
import { ethers } from "ethers";

const COINGECKO_IDS = ["usdt0", "ethena-usde", "USDai", "stargate-bridged-weth", "wrapped-monad", "agora-dollar"];

const COINGECKO_IDS_TO_TOKEN_NAME = {
  ethereum: ["ETH", "WETH"],
  usdt0: ["USDT0", "USDC"],
  "ethena-usde": ["USDe"],
  usdai: ["USDai"],
  "stargate-bridged-weth": ["WETH"],
  "wrapped-monad": ["wmon"],
  "agora-dollar": ["AUSD"],
};

export default class ValueUtil {
  static async getPreparatoryInfo() {
    let info = await this.refreshPreparatory();
    console.log("info,", info);

    if (info !== undefined) {
      ToolUtil.save("asdfaewfa", JSON.stringify(info));
      return info;
    }
    let infoStr = ToolUtil.load("asdfaewfa");
    if (infoStr !== null && infoStr !== undefined) {
      return JSON.parse(infoStr);
    }
    return {};
  }
  static async refreshPreparatory() {
    let preparatoryInfo;
    let i = 0;
    do {
      try {
        // preparatoryInfo = await this._getPreparatoryInfoFrom1();
      } catch (error) {
        console.log("net error", error);
      }
      if (preparatoryInfo !== undefined) {
        break;
      }

      if (preparatoryInfo === undefined) {
        try {
          preparatoryInfo = await this._getPreparatoryInfoFrom2();
        } catch (error) {
          console.log("net error", error);
        }
      }
      if (preparatoryInfo !== undefined) {
        break;
      }
      await ToolUtil.sleep(1);
    } while (i++ < 3);

    return preparatoryInfo;
  }

  static async _getPreparatoryInfoFrom1() {
    let api = PRICE_API;
    const r = await axios.get(api);
    let { tokenPrices } = r.data;
    let priceInfo = {};

    for (const key in tokenPrices) {
      priceInfo[key.toUpperCase()] = tokenPrices[key];
    }

    return {
      priceInfo,
    };
  }

  static async _getPreparatoryInfoFrom2() {
    let basePrice = await this.getBaseTokenPrice();
    if (basePrice === undefined) {
      return undefined;
    }

    // let lpPrice = await this.calculateLpPrice([...globalConfig.poolList], basePrice);

    let priceInfo = {
      ...basePrice,
    };

    // for (const key in priceInfo) {
    //   if (key === globalConfig.projectTokenKey.toUpperCase()) {
    //     priceInfo[key] = parseFloat(priceInfo[key].toFixed(4));
    //   } else {
    //     priceInfo[key] = parseFloat(priceInfo[key].toFixed(2));
    //   }
    // }

    return {
      priceInfo,
    };
  }

  static async calculateProjectTokenPrice() {
    return 0;
    // v2
    // let farmTokenBalance = await ContractUtil.getTokenBalance(PROJECT_TOKEN_LP_ADDRESS, PROJECT_TOKEN_ADDRESS)
    // let usdBalance = await ContractUtil.getTokenBalance(PROJECT_TOKEN_LP_ADDRESS, USDB_TOKEN_ADDRESS)
    // farmTokenBalance = ethers.utils.formatUnits(farmTokenBalance, 18)
    // usdBalance = ethers.utils.formatUnits(usdBalance, 18)
    // return (usdBalance * 1.0) / farmTokenBalance;
    //v3
    // let sqrtPriceX96 = await ContractUtil.getV3LpSlot0(globalConfig.projectLiquidityAddress)
    // let price = (sqrtPriceX96 / 2 ** 96) ** 2 * 10 ** 12
    // let tokenPrice = price
    // let tokenPrice = (1 / price)
    // return tokenPrice
  }

  static async getBaseTokenPrice() {
    let i = 0;
    let pricesMap;
    do {
      let ids = COINGECKO_IDS.join(",");
      try {
        pricesMap = await this.getPriceFromCoingecko(ids);
      } catch (error) {
        console.log(error);
      }
      if (pricesMap !== undefined) {
        break;
      }
      await ToolUtil.sleep(2);
    } while (i++ < 3);

    return pricesMap;
  }

  static async getPriceFromCoingecko(ids) {
    let api = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=USD`;
    const r = await axios.get(api);
    let priceMap = r.data;
    let retMap = {};
    for (const key in priceMap) {
      let values = COINGECKO_IDS_TO_TOKEN_NAME[key];
      for (const item of values) {
        retMap[item.toUpperCase()] = priceMap[key].usd;
      }
    }
    return retMap;
  }

  static async calculateLpPrice(lpTokenInfos, singleTokenPrice) {
    let priceInfos = {};
    let lps = lpTokenInfos.filter((item) => item.isLp);

    for (let i = 0; i < lps.length; i += 5) {
      let subInfos = lps.slice(i, i + 5);
      let addresses = subInfos.map((token) => token.address);
      let subRetInfos = await ContractUtil.getLpInfos(addresses);
      for (let j = 0; j < subInfos.length; j++) {
        let totalSupply = subRetInfos[j * 2];
        let reserves = subRetInfos[j * 2 + 1];
        let lpToken = subInfos[j];
        let price = this._calculateLpPrice(totalSupply, reserves, lpToken, singleTokenPrice);
        priceInfos[lpToken.tokenName.toUpperCase()] = price;
      }
    }

    return priceInfos;
  }

  static _calculateLpPrice(totalSupply, reserves, lpToken, baseTokenPrice) {
    let { decimals0, decimals1 } = lpToken;
    let [reserve0, reserve1] = reserves;

    let r0 = ethers.utils.formatUnits(reserve0, decimals0);
    let r1 = ethers.utils.formatUnits(reserve1, decimals1);

    let token0Price = baseTokenPrice[lpToken.symbol0.toUpperCase()];
    let token1Price = baseTokenPrice[lpToken.symbol1.toUpperCase()];

    let tvl = 0;
    if (token0Price !== undefined && token1Price !== undefined) {
      let tvl0 = r0 * 1.0 * token0Price;
      let tvl1 = r1 * 1.0 * token1Price;
      tvl = tvl0 + tvl1;
    } else if (token0Price !== undefined && token1Price === undefined) {
      tvl = r0 * 1.0 * token0Price * 2;
    } else if (token0Price === undefined && token1Price !== undefined) {
      tvl = r1 * 1.0 * token1Price * 2;
    } else {
      tvl = 0;
    }
    totalSupply = ethers.utils.formatUnits(totalSupply, lpToken.decimals);

    let price = tvl / totalSupply;
    return price;
  }
}
