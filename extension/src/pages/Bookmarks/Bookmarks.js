import React, { useEffect, useState } from 'react';

import Bookmark from 'components/Bookmarks/Bookmark/Bookmark';
import { getStoredItemPrice } from 'utils/pricing';

const pricingKeys = [
  'itemPricing', 'prices', 'pricingProvider', 'pricingMode', 'exchangeRate', 'currency',
  'customItemPrices', 'overpayAmounts', 'overpayPercentages',
];

const Bookmarks = () => {
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.alert !== undefined) {
      // eslint-disable-next-line no-alert
      alert(`${request.alert} is now tradable!`);
      sendResponse({ alert: request.alert });
    }
  });

  const [bookmarks, setBookmarks] = useState([]);
  const [pricingData, setPricingData] = useState({});

  const saveBookmarks = (bookmarksToSave) => {
    chrome.storage.local.set({ bookmarks: bookmarksToSave }, () => {
      setBookmarks(bookmarksToSave);
    });
  };

  const removeBookmark = (appID, contextID, assetID, added) => {
    const bookmarksToKeep = bookmarks.filter((bookmark) => {
      return (bookmark.itemInfo.appid !== appID || bookmark.itemInfo.contextid !== contextID
        || bookmark.itemInfo.assetid !== assetID || bookmark.added !== added);
    });

    saveBookmarks(bookmarksToKeep);
  };

  const editBookmark = (bookmarkData) => {
    const newBookmarks = bookmarks.map((bookmark) => (
      (bookmark.itemInfo.assetid === bookmarkData.itemInfo.assetid
      && bookmark.itemInfo.appid === bookmarkData.itemInfo.appid
      && bookmark.itemInfo.contextid === bookmarkData.itemInfo.contextid
      && bookmark.added === bookmarkData.added) ? bookmarkData : bookmark
    ));
    saveBookmarks(newBookmarks);
  };

  useEffect(() => {
    document.title = 'Bookmarks';

    chrome.storage.local.get('bookmarks', (result) => {
      setBookmarks(result.bookmarks);
    });

    const loadPricingData = () => {
      chrome.storage.local.get(pricingKeys, (result) => {
        setPricingData(result);
      });
    };
    loadPricingData();

    // keeps the prices up to date when they get refreshed or the pricing options change
    const listener = (changes, areaName) => {
      if (areaName === 'local' && pricingKeys.some((key) => changes[key])) loadPricingData();
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  return (
    <div>
      <h1>Bookmark and Notify</h1>
      <div className="bookmarks">
        <BookmarkContent
          bookmarks={bookmarks}
          pricingData={pricingData}
          remove={removeBookmark}
          edit={editBookmark}
        />
      </div>
    </div>
  );
};

const BookmarkContent = (props) => {
  if (props.bookmarks.length === 0) return 'You don\'t have any bookmarks yet. You can bookmark items from user inventories!';

  return props.bookmarks.map((bookmark) => (
    <Bookmark
      key={`${bookmark.itemInfo.appid}_${bookmark.itemInfo.contextid}_${bookmark.itemInfo.assetid}_${bookmark.added}`}
      bookmarkData={bookmark}
      price={getStoredItemPrice(bookmark.itemInfo, props.pricingData)}
      removeBookmark={props.remove}
      editBookmark={props.edit}
    />
  ));
};

export default Bookmarks;
