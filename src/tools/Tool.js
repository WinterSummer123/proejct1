import { ethers } from "ethers";

export default class ToolUtil {
  static getDateDiff(deadLine) {
    let now = new Date().getTime() / 1000;
    let diff = Math.floor(deadLine - now);
    return diff;
  }
  // day:hour:min
  static formatCountdownTime(remainingTime) {
    if (remainingTime <= 0) {
      return "0d 0h 0m";
    }
    let day = Math.floor(remainingTime / 86400); // 86400 day
    let hour = Math.floor((remainingTime % 86400) / 3600);
    let min = Math.floor((remainingTime - day * 86400 - hour * 3600) / 60);

    let ret = "";
    ret = day + "d ";
    ret += hour + "h ";
    ret += min + "m";
    return ret;
  }

  static formatDate(seconds) {
    let date = new Date(seconds * 1000);
    let year = date.getFullYear();
    let hour = date.getHours();
    let month = date.getMonth() + 1;
    let day = date.getDate();
    let minute = date.getMinutes();
    let str = `${month}/${day}/${year} ${hour}h:${minute}m`;

    return str;
  }

  static isAccountBlank(account) {
    if (account === null || account === undefined || account === "") {
      return true;
    }
    return false;
  }

  static sliceAccount(account) {
    if (this.isAccountBlank(account)) {
      return "";
    }
    return account.slice(0, 4) + "..." + account.slice(-5);
  }

  static isValueBlank(value) {
    if (
      value === null ||
      value === "" ||
      value === undefined ||
      value === "0.0" ||
      value === "0" ||
      value === 0
    ) {
      return true;
    }

    return false;
  }

  static convertToThousandSeparator(num, decimal = 2) {
    if (
      num === "" ||
      num === undefined ||
      num === null ||
      parseFloat(num) === 0
    ) {
      return 0;
    }
    let num2 = parseFloat(num).toFixed(decimal);

    var res = num2.toString().replace(/\d+/, function (n) {
      return n.replace(/(\d)(?=(\d{3})+$)/g, function ($1) {
        return $1 + ",";
      });
    });
    return res;
  }

  static trimZero(num) {
    let numStr = num.toString();
    if (numStr.indexOf(".") <= 0) {
      return num;
    }

    try {
      let dotIndex = numStr.indexOf(".");
      let intPart = numStr.substring(0, dotIndex);
      let decimalPart = numStr.substring(dotIndex + 1);
      while (decimalPart.endsWith("0")) {
        decimalPart = decimalPart.substring(0, decimalPart.length - 1);
      }
      if (decimalPart === "") {
        numStr = intPart;
      } else {
        numStr = intPart + "." + decimalPart;
      }
    } catch (error) {
      return num;
    }
    return numStr;
  }

  static formatPrice(num, decimal, reserve = decimal, hz = false) {
    let res = this.convertToThousandSeparator(num, decimal);
    if (hz && parseFloat(res) === 0) {
      return "";
    }
    res = this.trimZero(res);

    return "$" + res.toString();
  }

  static formatPercentage(num, dec) {
    if (num < 0) {
      return "0%";
    }
    let res = this.convertToThousandSeparator(num, dec);
    if (res === "0") {
      return "";
    }
    res = this.trimZero(res);
    return res + "%";
  }

  static formatNumber(num, dec = 2, hz = true) {
    let res = this.convertToThousandSeparator(num, dec);

    if (hz) {
      res = this.trimZero(res, dec);
    }
    return res;
  }

  static async sleep(second) {
    let p = new Promise(function (resolve, reject) {
      setTimeout(function () {
        resolve();
      }, second * 1000);
    });
    await p;
  }

  static _isDecimalOverflow(value, decimal) {
    value = value.toString();
    let i = value.indexOf(".");
    if (i < 0) {
      return false;
    }
    value = value.substring(i + 1);
    if (value === "") {
      return false;
    }

    if (value.length <= decimal) {
      return false;
    }

    return true;
  }

  static _truncateDecimal(value, decimals, isTrim = true) {
    value = value.toString();
    let i = value.indexOf(".");
    // 1.00000
    if (i > -1) {
      let intPart = value.substring(0, i);
      let decimalPart = value.substring(i + 1, decimals + i + 1);
      while (decimalPart.endsWith(0) && isTrim) {
        //trim
        decimalPart = decimalPart.substring(0, decimalPart.length - 1);
      }
      // 1.
      if (value.endsWith(".") || decimalPart === "") {
        value = intPart;
      } else {
        value = intPart + "." + decimalPart;
      }
    }
    return value;
  }

  static fixDecimal(value, fixedNum, maxNum, tokenDecimal) {
    if (this.isValueBlank(value)) {
      return value;
    }

    if (typeof value !== "string") {
      value = value.toString();
    }

    if (typeof maxNum !== "string") {
      maxNum = maxNum.toString();
    }

    if (!this._isDecimalOverflow(value, tokenDecimal)) {
      let inputValue = ethers.utils.parseUnits(value, tokenDecimal);
      let maxNumWei = ethers.utils.parseUnits(maxNum, tokenDecimal);
      if (inputValue.gte(maxNumWei)) {
        return maxNum;
      }
    }

    value = this._truncateDecimal(value, fixedNum, false);
    return value;
  }

  static save(key, value) {
    if (window.localStorage === undefined) {
      window[key] = value;
    } else {
      window.localStorage.setItem(key, value);
    }
  }

  static load(key) {
    if (window.localStorage === undefined) {
      return window[key];
    } else {
      return window.localStorage.getItem(key);
    }
  }

  static strEqual(str1, str2, caseInsensitive) {
    if (caseInsensitive) {
      return str1.toLowerCase() === str2.toLowerCase();
    } else {
      return str1 === str2;
    }
  }
}
