import { ethers } from "ethers";
import globalConfig from "../globalConfig";
import ContractUtil from "./ContractUtil";
import ValueUtil from "./ValueUtil";

export default class Starter {
  static async start() {
    let { priceInfo = {} } = await ValueUtil.getPreparatoryInfo();

    if (process.env.NODE_ENV === "development") {
      console.log(priceInfo);
    }

    let retProjectInfo = await this.calcProjectInfo(priceInfo);
    return retProjectInfo;
  }

  static async calcProjectInfo(priceInfo) {
    let newGlobalConfig = {};

    for (let chain in globalConfig) {
      let info = globalConfig[chain];
      let poolList = await this.initializePool(info.poolList, priceInfo, chain);
      let totalTvl = 0;
      poolList.forEach((item) => {
        totalTvl += item.tvl;
      });

      let stakedList = await this.initializeStakedList(info.stakedList, priceInfo, totalTvl, chain);

      newGlobalConfig[chain] = {
        poolList,
        stakedList,
        totalTvl,
      };
    }

    return newGlobalConfig;
  }

  static async initializePool(configPools, priceInfo, chain) {
    configPools = configPools.filter((pool) => !pool.isLp);
    let farmAddressSet = new Set();
    configPools.forEach((item) => {
      farmAddressSet.add(item.farmAddress);
    });
    let processedPools = [];
    for (const farmAddress of farmAddressSet) {
      let poolTvls = await ContractUtil.getPoolTotalTvl(farmAddress, chain);

      let poolTvlMap = {};
      poolTvls.forEach((element) => {
        poolTvlMap[element.pid.toNumber()] = element;
      });

      let pools = configPools.filter((item) => item.farmAddress === farmAddress);

      pools = this._processPoolTvlAndPrice(pools, poolTvlMap, priceInfo);
      this._processRewardPrice(pools, priceInfo);
      pools = this._processApyInfo(pools);
      processedPools.push(...pools);
    }
    return processedPools;
  }

  static async initializeStakedList(configPools, priceInfo, farmTotalTvl, chain) {
    let farmAddressSet = new Set();
    configPools.forEach((item) => {
      farmAddressSet.add(item.farmAddress);
    });
    let processedPools = [];
    for (const farmAddress of farmAddressSet) {
      let poolTvls = await ContractUtil.getPoolTotalTvl(farmAddress, chain);

      let poolTvlMap = {};
      poolTvls.forEach((element) => {
        poolTvlMap[element.pid.toNumber()] = element;
      });
      let pools = configPools.filter((item) => item.farmAddress === farmAddress);

      pools.forEach((pool) => {
        let poolTvl = poolTvlMap[pool.pid];
        if (poolTvl === undefined) {
          return;
        }
        let tvlAmount = parseFloat(ethers.utils.formatUnits(poolTvl.tvl, 18));
        pool.tvl = tvlAmount;
        let apy;
        if (chain === "plasma") {
          apy =
            tvlAmount === 0 ? ((40 * 365) / farmTotalTvl) * 100 : ((40 * 365) / (farmTotalTvl + tvlAmount * 20)) * 100;
        } else {
          apy =
            tvlAmount === 0 ? ((20 * 365) / farmTotalTvl) * 100 : ((20 * 365) / (farmTotalTvl + tvlAmount * 20)) * 100;
        }

        pool.apy = apy;

        let priceKey = pool.priceKey === undefined ? pool.tokenName.toUpperCase() : pool.priceKey.toUpperCase();
        let price = priceInfo[priceKey] === undefined ? pool.price : priceInfo[priceKey];
        pool.price = price;
      });

      processedPools.push(...pools);
    }

    return processedPools;
  }

  static _processPoolTvlAndPrice(configPools, poolTvlMap, priceInfo) {
    let poolInfos = configPools.map((element) => {
      let poolTvl = poolTvlMap[element.pid];
      if (poolTvl === undefined) {
        return element;
      }

      let tvlAmount = parseFloat(ethers.utils.formatUnits(poolTvl.tvl, element.decimals));
      let priceKey = element.priceKey === undefined ? element.tokenName.toUpperCase() : element.priceKey.toUpperCase();
      let price = priceInfo[priceKey] === undefined ? element.price : priceInfo[priceKey];

      return {
        ...element,
        tvl: parseFloat((tvlAmount * price).toFixed(2)),
        tvlAmount: tvlAmount,
        price,
      };
    });
    return poolInfos;
  }

  static _processRewardPrice(poolInfos, priceInfo) {
    poolInfos.forEach((item) => {
      item.rewardTokenInfos.forEach((rewardInfo) => {
        let price =
          priceInfo[rewardInfo.tokenName.toUpperCase()] === undefined
            ? rewardInfo.price
            : priceInfo[rewardInfo.tokenName.toUpperCase()];
        rewardInfo.price = price;
      });
    });
  }

  static _processApyInfo(poolInfos) {
    return poolInfos.map((item) => {
      return this._processApyForItem(item);
    });
  }

  static _processApyForItem(item) {
    return {
      ...item,
      totalApr: item.poolApr + item.reinvestmentApr + item.boostApr,
    };
  }
}
