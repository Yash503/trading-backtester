# Ruleline

Ruleline lets you build a trading strategy without writing code and compare it with buying and holding the same stock. Use fictional prices to learn the controls or import daily prices for one US stock. The simulation runs in your browser.

## Try your first backtest

1. **[Launch Ruleline](https://yash503.github.io/trading-backtester/)** or open `index.html` locally. No installation or account is required.
2. In **Strategy Builder**, keep **Classic crossover** and click **Run backtest**. The demo starts with $10,000 and zero trading costs.
3. In **Backtester**, compare **Total return** with **Buy & hold**. Switch the chart from **Portfolio** to **Drawdown** to see how far the strategy fell from its previous peak.
4. Choose **Medium** under **Trading costs** and run again with the same dates. This adds a $1 fee per fill and 5 basis points (0.05%) of slippage to each purchase and sale. Compare the two runs to see how costs affect the result.

**Synthetic demo** uses fictional weekday prices, including market holidays. Import historical data before drawing conclusions about a particular stock.

## Build a strategy

Choose an example to edit or select **Blank canvas** to start from scratch. Choosing an example replaces your current edits. Each moving average is the simple average of the closing prices over the selected number of sessions.

| Example | Buy when | Sell when |
| --- | --- | --- |
| Classic crossover | The 20-session average crosses above the 50 | It crosses back below |
| Fast crossover | The 5-session average crosses above the 20 | It crosses back below |
| Slow crossover | The 50-session average crosses above the 200 | It crosses back below |
| Price trend | The close crosses above the 50-session average | It crosses back below |
| Mean reversion | The close crosses below the 20-session average | It crosses back above |

Drag a rule block onto **Buy** or **Sell**, or select a branch and click a block. Add at least one condition to each branch. Use two different whole periods from 1 to 500. A period of 1 means the closing price.

- **Crosses above** fires only on the session the first value moves above the second. **Is above** stays true on every session it remains higher. The same distinction applies to **below**.
- **AND** requires every condition on that branch to be true on the same session. **OR** requires any one.
- Set the percentage of cash to spend on entry. Ruleline holds one long position at a time and sells the entire position on exit.

For example, add **1 is above 200** to the classic buy branch and choose **AND**. The 20/50 crossover now triggers a purchase only if the stock also closes above its 200-session average that day.

**Save strategy** stores one set of rules and the position size in this browser. Saving again replaces it. Use **Load saved** to restore it. Imported prices, dates, capital and costs are session-only.

## Import daily prices

Click **Import CSV** and select an unquoted file for one stock. The filename identifies the instrument. This short example shows the format.

```csv
Date,Open,Close
2024-01-02,100,102
2024-01-03,103,101
2024-01-04,101,104
```

Use unique weekday dates in YYYY-MM-DD format and positive prices. Include earlier sessions so the averages are ready at the start of your test. The 20/50 strategy needs 51 rows to evaluate its first signal and a 52nd row to fill it. The 50/200 strategy needs at least 202 rows for a fill.

If you include **Adj Close** or **adjusted_close**, supply raw Open and Close. Ruleline scales the open by adjusted close divided by raw close and uses the adjusted close for signals and valuation. Otherwise, use consistently adjusted prices. Dividends and splits are not applied separately.

Files stay in your browser. Check for missing sessions before importing. Ruleline treats the next available row as the next trading session, even across unexpected gaps.

## Read the results

- **Portfolio** compares your account value at each close with buying and holding from the first selected open. Both portfolios pay the same fee and slippage rates. **Excess return** is the difference in their returns in percentage points.
- **Price** shows the stock's closing price. Hover over a chart or focus it and use the left and right arrow keys to inspect individual sessions.
- **Maximum drawdown** measures the largest percentage decline from a previous portfolio peak, starting with your initial capital. **Win rate** counts profitable completed trades after costs and excludes open positions.
- **Trade history** shows the signal date, execution date, units, fill price, fee, remaining cash and realised profit or loss. Filter by buys or sells to check individual orders.

Signals are evaluated at the close and fill at the next available open within the test period. Slippage raises purchase prices and lowers sale prices. Opposing signals cancel. If you see no fills, check for a crossover after warm-up, enough cash for a whole unit plus fees, and a session after the signal. Open positions are valued at the final close.

## Optional local tools

With Python 3.9 or later, run `python3 history.py AAPL` to request daily prices from [EODHD](https://eodhd.com/financial-apis/api-for-historical-data-and-volumes), then import the CSV. The script uses the EODHD_TOKEN environment variable or tries demo access. Coverage depends on your plan. Keep credentials and licensed data private.

Run `node --test` with Node.js 22 or later to check the engine. Open `smoke.html` locally to exercise the interface.

Ruleline is an educational simulator. It cannot place live orders, borrow funds or sell short. Simulated returns do not predict future performance.
