# Breadshift

**Can a bakery earn more by baking less?** Breadshift is an offline reinforcement learning simulator. You run a bakery from 7 AM to 3 PM, choose a batch every hour and see how those decisions affect sales, leftovers and margin. A Q-learning agent and two restocking rules play the same shifts so you can compare their decisions with yours.

[Run your first shift](#run-your-first-shift) · [Compare strategies](#compare-strategies) · [Import demand](#import-demand) · [How Q-learning works](#how-q-learning-works) · [Reproduce the results](#reproduce-the-results)

![Breadshift at 7 AM on Day 01. The agent proposes four trays with 16 rolls in total.](./docs/images/simulator.jpg)

## Run your first shift

### 1. Open the bakery

1. Download and extract the repository ZIP, or use your existing local copy.
2. Open the **Breadshift** folder and double-click [index.html](./index.html). Keep `app.js`, `model.js` and `style.css` in the same folder.
3. Check that the screen shows **Simulated demand**, **Day 01** and **Q-learning agent**. Training runs automatically in your browser.

You can play offline without installing anything. Node.js is only needed for the command-line tests.

### 2. Bake the first batch

Leave the proposed **16 rolls** in place. The illustration previews what will be available after baking. **On shelf** still reads zero because the bakery opens empty.

Select **Next hour** once. At 8 AM, the first row of the **Shift log** shows what happened between 7 and 8 AM.

| What happened | Calculation | Result |
| --- | --- | ---: |
| The oven ran once | 4 trays × 4 rolls | 16 rolls |
| Customers asked for 3 rolls | 3 sold × $3.00 | $9.00 revenue |
| The bakery paid for the whole batch | 16 × $1.20 + $2.00 oven charge | $21.20 cost |
| Unsold rolls carried into the next hour | 16 baked − 3 sold | 13 rolls |
| The first hour ended at a loss | $9.00 − $21.20 | **−$12.20** |

The agent now proposes **0 rolls**. It can sell the 13 rolls already on the shelf without paying to run the oven again. This is why an action that loses money in one hour can still pay off over the shift.

### 3. Finish the day and read the log

Select **Run day** to finish automatically. Use **Pause** to inspect a decision, or keep choosing **Next hour** to advance one hour at a time.

At 3 PM, the agent has baked 24 rolls in two batches, sold all 24 and missed one sale. Its closing margin is **$39.20**. You can check the result from the receipts and costs.

```text
Sales       24 × $3.00      $72.00
Rolls       24 × $1.20     −$28.80
Oven runs    2 × $2.00      −$4.00
Daily margin                $39.20
```

![Day 01 closing totals and all eight hourly decisions. The two batches were baked at 7 AM and 11 AM.](./docs/images/shift-log.jpg)

Read the log **from the bottom up** to follow the day in order. Each row shows that hour’s margin. The **Net margin** card adds all completed hours together. **Missed sales** counts individual rolls requested when the shelf was empty.

Select **Export CSV** before restarting or changing days to save the completed rows in chronological order. For Day 01 the file is named `breadshift-day-01.csv`.

### 4. Change one decision and replay

What if you had baked one fewer tray at opening?

1. Select **Replay day**. The same eight hours of demand will repeat.
2. Select **−** once to change 16 rolls to **12**. This switches the strategy to **Manual control**.
3. Select **Next hour**. You should see 9 rolls on the shelf and a margin of **−$7.40**.
4. Select **Use agent**, then **Run day**. The agent makes the remaining seven decisions using the new stock level.
5. Compare the two runs below. To make every decision yourself, stay in manual mode and select **Next hour** after each batch.

| Day 01 opening choice | Sold | Missed | Left at close | Daily margin |
| --- | ---: | ---: | ---: | ---: |
| Agent chooses 16 rolls | 24 | 1 | 0 | $39.20 |
| You choose 12, then the agent takes over | 25 | 0 | 3 | $35.40 |

The smaller opening batch saved $4.80 in the first hour. By closing, the bakery had baked 28 rolls and run the oven three times. It filled one extra order but earned **$3.80 less**. Try the same experiment on **Day 02** using the arrow beside the day number.

## Compare strategies

Select **Benchmarks** to compare all three automated strategies across the same **500 simulated test days**. Each strategy decides how much to bake before seeing the current hour’s demand. Your manual decisions leave these results unchanged.

| Strategy | How it chooses a batch | Daily margin | Missed sales | Left at close |
| --- | --- | ---: | ---: | ---: |
| **Q-learning** | Uses the hour, stock and demand so far to estimate which batch will earn the most through closing. | **$88.87** | 2.44 | **1.46** |
| **Fixed target** | Aims for 13 rolls every hour. This target earned the highest margin among targets from 0 to 20 in training. | $73.85 | **1.10** | 11.49 |
| **Hourly average** | Aims for the rounded average demand for this hour in the training data. | $77.96 | 5.54 | 2.01 |

Both restocking rules subtract current stock from their target and round up to whole trays within capacity. A target of 13 on an empty shelf therefore means baking 16 rolls.

![Benchmark chart and table showing the highest average margin for Q-learning and the fewest missed sales for the fixed target.](./docs/images/benchmarks.jpg)

Compared with the fixed target, the agent earned **$15.02 more per simulated day** and left **10.03 fewer rolls** at closing. It also missed **1.34 more sales**. If serving every customer matters more than margin, the fixed rule deserves a look.

These figures describe the built-in simulation. The model assumes rolls are ready immediately, remain sellable through the shift and have no value after closing. Margin covers ingredients and the oven charge only. It excludes labor, rent and other operating costs.

## Import demand

### 1. Try the included sample

1. Save your current shift log if you want to keep it. Importing restarts the shift.
2. Select **Import CSV** → **Choose File** and pick [example.csv](./example.csv) from the Breadshift folder.
3. Select **Train on CSV**. Look for **Imported demand** beside the day controls.
4. Open **Benchmarks**. The sample contains 40 synthetic days. The first 32 train the strategies and the final 8 test them. The agent’s average daily margin should be **$83.25**.
5. To return to the original data, select **Import CSV** → **Use simulation**, or reload the page.

![Import hourly demand dialog with the eight hourly columns, file chooser and Train on CSV button.](./docs/images/import-csv.jpg)

### 2. Prepare your own file

Use one row per day, oldest first. Each number counts **rolls requested**, including sales you could not fill. If you sold 10 rolls and turned away requests for 3 more, enter 13. Using only receipts can make a busy hour look quiet when stock runs out.

This excerpt shows the optional header and the first three days of the sample. Use at least 10 days for a complete file.

```csv
07,08,09,10,11,12,13,14
7,11,15,5,11,7,3,3
0,1,6,4,4,3,2,5
4,13,17,11,9,11,3,9
```

- Include exactly eight comma-separated counts per day. The first covers 7–8 AM and the last covers 2–3 PM.
- Use whole numbers from 0 to 100. Omit dates, thousands separators, quotes, blank cells and extra columns.
- Keep the header exactly as shown or omit it. Include 10 to 10,000 days in a file no larger than 1,000,000 bytes.
- The first 80% of rows, rounded down, are training days. The remaining rows become playable test days. With a small test set, a single unusual day can change the averages substantially.

The browser processes the file locally. Reloading clears the imported data. **Export CSV** produces one row per hour with decisions and outcomes. To import that demand again, group each day’s eight `demand` values into a single row.

## How Q-learning works

The agent learns a table of scores. Each score estimates how much margin a batch will earn **from the current hour through closing**, including later decisions. This gives the agent a way to weigh the cost of running the oven now against the value of having stock later.

### One training hour

1. **Observe the state.** The agent knows the hour, the number of rolls on the shelf and how busy the day has been. It compares requests so far with typical cumulative demand through the previous hour.
2. **Choose an action.** Bake 0, 4, 8, 12 or 16 rolls. The shelf holds 20, so with 13 already in stock the only legal choices are 0 or 4.
3. **Reveal demand.** Sell as many rolls as possible. Carry leftover stock forward and record unmet requests as missed sales.
4. **Calculate the reward.** Subtract $1.20 per roll baked and $2 for a nonempty batch from sales revenue. An idle oven costs nothing. Missed sales earn no revenue and incur no additional penalty.
5. **Update the table.** Move the score for the chosen action toward the reward plus the best feasible score for the next hour. At closing the future score is zero.

The update in [model.js](./model.js) uses this rule, with money stored in cents.

```text
target = hourly reward + best next score
new score = old score + learning rate × (target − old score)
```

| Training setting | Value |
| --- | --- |
| Practice | 60,000 shifts × 8 hours = 480,000 decisions |
| Demand bands | Five bands, with a new band beginning at 65%, 90%, 110% and 135% of expected demand so far |
| Opening state | Middle demand band whenever expected demand so far is zero |
| Table size | 8 hours × 5 demand bands × 21 stock levels × 5 actions = 4,200 entries |
| Exploration | Chance of choosing a random legal action falls from 60% to about 5% |
| Learning rate | `0.7 / visits^0.55`, counted separately for each state and action |
| Discount factor | 1, so a dollar earned later in the shift counts equally |
| Evaluation | Choose the best legal action. If that action has never been tried in this state, use the hourly average rule. |

The built-in generator varies traffic across days and adds noise to each hour. A busy morning can therefore give the agent information about the afternoon. The agent trains at startup or when the data changes. Playing and replaying shifts leaves its learned scores unchanged.

## Reproduce the results

With **Node.js 18 or later**, run the following from the repository root. No package installation is needed.

```sh
node Breadshift/test.cjs
```

From inside the Breadshift folder, use `node test.cjs`. The test prints the three strategies’ averages and ends with this message on success.

```text
All checks passed. Fixed target: 13 rolls.
```

The benchmark generates 2,500 training days with seed `101`, samples practice shifts and actions with seed `29`, then evaluates on 500 separate days with seed `2027`. The tests cover costs, capacity, invalid actions, stock conservation, CSV parsing, the chronological split and repeatability. They also check that the agent beats both rules on margin and leaves fewer rolls than the fixed target on this dataset.

### Project files

| File | Where to start |
| --- | --- |
| [index.html](./index.html) | Page structure, controls and the bakery illustration |
| [style.css](./style.css) | Layout, colors and responsive styles |
| [app.js](./app.js) | Shift controls, live metrics, benchmark chart and CSV handling |
| [model.js](./model.js) | Demand generator, inventory rules, Q-learning and evaluation |
| [example.csv](./example.csv) | 40 synthetic days for testing imports |
| [test.cjs](./test.cjs) | Automated checks and repeatable benchmark |

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| The page opens as source code | Extract the whole folder and open the local `index.html` in a browser. A repository file preview only displays the source. |
| The illustration appears but the numbers are blank | Check that JavaScript is enabled and that `model.js` and `app.js` are beside `index.html`. Reload the page. |
| The **+** button is disabled | The oven is at four trays or another tray would exceed the 20-roll shelf limit. |
| **Run day** has changed to **Use agent** | You are in manual mode. Select **Use agent** to restore Q-learning, then **Run day**. |
| The numbers differ from this guide | Restore **Simulated demand**, select **Day 01** and restart with **Q-learning agent**. Check whether you are comparing a single shift with a multi-day average. |
| The CSV importer flags a day | Count data rows starting at 1 after the optional header. Check that day for missing entries, an extra date column or a value outside 0–100. |
