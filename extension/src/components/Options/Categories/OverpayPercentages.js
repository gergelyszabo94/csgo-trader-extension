import React, { useState, useEffect } from 'react';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import CustomA11yButton from 'components/CustomA11yButton/CustomA11yButton';

import { setOverpayPercentage, removeOverpayPercentage, clearOverpayPercentages } from 'utils/pricing';

const OverpayPercentages = () => {
  const [overpayPercentages, setOverpayPercentages] = useState({});
  const [edits, setEdits] = useState({});

  useEffect(() => {
    chrome.storage.local.get(['overpayPercentages'], (result) => {
      setOverpayPercentages(result.overpayPercentages || {});
    });

    const listener = (changes, areaName) => {
      if (areaName !== 'local') return;
      if (changes.overpayPercentages) setOverpayPercentages(changes.overpayPercentages.newValue || {});
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  const entries = Object.entries(overpayPercentages);

  const save = (assetID, entry) => {
    const value = parseFloat(String(edits[assetID]).replace(',', '.'));
    if (!Number.isFinite(value) || value < 0 || value > 999) return;
    setOverpayPercentage(assetID, value, entry.marketHashName, entry.name).then(() => {
      setEdits((current) => {
        const { [assetID]: removed, ...rest } = current;
        return rest;
      });
    });
  };

  return (
    <div style={{ padding: '10px 0' }}>
      <h3>Overpay percentages</h3>
      <p>
        Overpay percentages you set for your items in your inventory. They will be added to the market price
        for those exact items (by asset ID) as a percentage and are only visible to you.
        Set them by selecting an item in your inventory.
      </p>
      {entries.length === 0 ? <p>No overpay percentages set.</p> : (
        <>
          <table style={{ borderCollapse: 'separate', borderSpacing: '0 10px' }}>
            <thead>
              <tr>
                <th style={{ paddingRight: '40px' }}>Item</th>
                <th style={{ paddingRight: '40px' }}>Asset ID</th>
                <th style={{ paddingRight: '40px' }}>Overpay Percentage</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(([assetID, entry]) => (
                <tr key={assetID}>
                  <td style={{ paddingRight: '40px' }}>{entry.marketHashName || entry.name}</td>
                  <td style={{ paddingRight: '40px' }}>{assetID}</td>
                  <td style={{ paddingRight: '40px', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <input
                        type="text"
                        className="input"
                        style={{ width: '90px' }}
                        value={edits[assetID] !== undefined
                          ? edits[assetID]
                          : entry.percentage}
                        onChange={(event) => setEdits({ ...edits, [assetID]: event.target.value })}
                      />
                      <span>%</span>
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {edits[assetID] !== undefined && (
                      <button
                        type="button"
                        className="button button__save"
                        onClick={() => save(assetID, entry)}
                      >
                        Edit percentage
                      </button>
                    )}
                    <CustomA11yButton action={() => removeOverpayPercentage(assetID)} title="Delete overpay percentage">
                      <FontAwesomeIcon icon={faTrash} className="delete" />
                    </CustomA11yButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="button button__save" onClick={() => clearOverpayPercentages()}>
            Clear all
          </button>
        </>
      )}
    </div>
  );
};

export default OverpayPercentages;
