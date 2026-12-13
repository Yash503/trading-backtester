# Ruleline

Build trading rules visually and compare a virtual portfolio with buying and holding one US stock.

## First run

Open **index.html** in a modern browser. No installation or credentials are required. Choose **Run backtest** to try a $10,000 portfolio on fictional weekday prices. In **Backtester**, change the dates, capital, fixed dollar fee or slippage in basis points, then rerun. Hover over the plot to inspect a session. Use the chart menu for price and drawdown.

**Strategy Builder** starts with the classic 20/50 simple moving average crossover. Try fast (5/20), slow (50/200), price trend (close crossing above the 50-session average) or mean reversion (close crossing below the 20-session average). The reverse crossing exits. Slow needs at least 202 rows for a possible fill. Selecting a card replaces unsaved edits.

**Trading costs** start at Zero ($0, 0 bps). Compare Low ($0, 1 bp), Medium ($1, 5 bps) and High ($5, 20 bps), or edit either field for Custom. These illustrative scenarios apply to each fill in both portfolios. One basis point is 0.01%. Medium costs $6 on a $10,000 purchase before rounding to whole units.

**Editing and saving** Drag conditions to the buy or sell branch, or select a branch and click a condition. Use 1 for daily close. AND requires every rule on the branch, OR requires any one. A crossing requires a change from below or equal to above, or the reverse. A level condition can stay true for many sessions. Save stores one versioned strategy locally, replacing the previous save. Browser storage on file URLs varies. Imported prices and run settings are session-only.

## Historical prices

Import one unquoted CSV per instrument. File name identifies the instrument. Include earlier rows for indicator warm-up. Example fictional input follows.

```csv
Date,Open,Close
2024-01-02,100,102
2024-01-03,103,101
```

Use consistently adjusted prices. If Adj Close or adjusted_close is present, provide raw open and close. The engine multiplies open by adjusted close divided by raw close and uses adjusted close as the closing price. This approximates total-return exposure in adjusted units. Historical share counts and fees can differ from a raw-share ledger. No dividends or splits are applied separately.

Optional **history.py** uses the [EODHD daily endpoint](https://eodhd.com/financial-apis/api-for-historical-data-and-volumes). With Python 3.9+ and an authorised EODHD_TOKEN environment variable, run `python3 history.py AAPL` and import the resulting file. Without a token the script tries demo access. It requests history from January 1990, excluding today before 6 pm New York time. Verify the returned coverage and completed sessions. Access depends on provider, symbol and plan. Keep credentials and licensed files private.

## Simulation

The static interface in app.js passes two fixed branches to engine.js. This limits graph complexity and prevents cycles. No server receives imported files. The engine waits for the longest lookback plus one observation. Only closes inside the test generate orders. Conflicting signals cancel. A buy while flat uses a percentage of available cash including fees. A sell closes the entire position. Orders fill at the next supplied open with adverse slippage, subject to affordability. The benchmark invests at the first selected open with the same costs. Cash earns no interest.

Equity equals cash plus holdings at each close. Return compares ending equity with initial capital. Maximum drawdown measures the largest proportional fall from a running peak including initial capital. Win rate counts profitable round trips after costs and excludes open positions. Display amounts are rounded.

## Verification and release priorities

Run `node --test` with Node 22 or newer. The hand-worked case buys 100 units at $100 and sells at $110, ending at $11,000. GitHub Actions also serves smoke.html to exercise synthetic drag events and chart rendering.

Before publishing real results, verify source rights and session completeness against an exchange calendar, reconcile corporate actions independently, and check browser interactions on desktop and mobile. The importer rejects invalid rows but cannot distinguish missing sessions from closures. The synthetic generator includes weekday holidays. Single-stock selection can introduce survivorship bias. No live orders, leverage, shorting or portfolio optimisation.

Educational simulation only. Past performance does not guarantee future results.
