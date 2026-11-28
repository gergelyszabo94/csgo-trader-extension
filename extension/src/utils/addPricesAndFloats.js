import { getFloatInfoFromCache } from 'utils/floatCaching';
import {
  getPrice, getStickerPriceTotal, getCustomPrice, getOverpayAmount, getOverpayPercentage,
} from 'utils/pricing';
import itemTypes from 'utils/static/itemTypes';
import { getPattern, parseStickerInfo, parseCharmInfo } from 'utils/utilsModular';
import { currencies } from 'utils/static/pricing';

const addPricesAndFloatsToInventory = (inventory) => new Promise((resolve, reject) => {
  chrome.storage.local.get(
    ['prices', 'exchangeRate', 'currency', 'itemPricing', 'pricingProvider', 'pricingMode', 'customItemPrices', 'overpayAmounts', 'overpayPercentages'],
    ({
      prices, exchangeRate, currency, itemPricing, pricingProvider, pricingMode, customItemPrices, overpayAmounts, overpayPercentages,
    }) => {
      if (itemPricing) {
        let total = 0.0;
        const floatCacheAssetIDs = inventory.map((item) => {
          return item.assetid;
        });
        getFloatInfoFromCache(floatCacheAssetIDs).then(
          (floatCache) => {
            inventory.forEach((item) => {
              let itemPrice = getCustomPrice(item.assetid, customItemPrices, exchangeRate, currency);
              if (itemPrice) {
                item.price = itemPrice;
                total += parseFloat(itemPrice.price);
              } else if (prices[item.market_hash_name] !== undefined
                && prices[item.market_hash_name] !== 'null') {
                itemPrice = getPrice(item.market_hash_name, item.dopplerInfo, prices,
                  pricingProvider, pricingMode, exchangeRate, currency);
                item.price = itemPrice;
                total += parseFloat(itemPrice.price);
              }
              
              // Add overpay amount if set
              const overpay = getOverpayAmount(item.assetid, overpayAmounts, exchangeRate, currency);
              if (overpay && item.price) {
                const basePrice = parseFloat(item.price.price);
                const overpayAmount = parseFloat(overpay.amount);
                const totalPrice = basePrice + overpayAmount;
                item.price = { price: totalPrice.toFixed(2), display: currencies[currency].sign + totalPrice.toFixed(2) };
                total = total - basePrice + totalPrice;
              }
              
              // Add overpay percentage if set
              const overpayPct = getOverpayPercentage(item.assetid, overpayPercentages);
              if (overpayPct && item.price) {
                const basePrice = parseFloat(item.price.price);
                const overpayAmount = basePrice * (overpayPct.percentage / 100);
                const totalPrice = basePrice + overpayAmount;
                item.price = { price: totalPrice.toFixed(2), display: currencies[currency].sign + totalPrice.toFixed(2) };
                total = total - basePrice + totalPrice;
              }
              
              if (((floatCache[item.assetid] !== undefined && floatCache[item.assetid] !== null) || item.floatInfo)
                && itemTypes[item.type.key].float) {
                item.floatInfo = floatCache[item.assetid] ? floatCache[item.assetid] : item.floatInfo;
                item.patternInfo = getPattern(item.market_hash_name, item.floatInfo?.paintseed);
              }
              const stickers = parseStickerInfo(item.descriptions, 'direct', prices,
                pricingProvider, pricingMode, exchangeRate, currency);
              const charms = parseCharmInfo(item.descriptions, 'direct', prices,
                pricingProvider, pricingMode, exchangeRate, currency);
              const stickerPrice = getStickerPriceTotal(stickers, currency);
              const charmPrice = getStickerPriceTotal(charms, currency);
              item.stickers = stickers;
              item.stickerPrice = stickerPrice;
              item.charms = charms;
              item.charmPrice = charmPrice;
              item.totalAddonPrice = getStickerPriceTotal([...(stickers || []), ...(charms || [])], currency);
            });
            resolve({
              items: inventory,
              total,
            });
          },
        ).catch(reject);
      } else {
        resolve({
          items: inventory,
          total: null,
        });
      }
    },
  );
});

export default addPricesAndFloatsToInventory;
