# Candy Snake

An autonomous Snake game built with JavaScript and HTML Canvas. The snake learns which turns lead to candy through **Q-learning**. During live play, a **Hamiltonian cycle** gives it a safe route through all 256 cells.

The snake starts five cells long. Eating **251 candies** fills the 16 × 16 board and starts a new run.

## Run locally

1. Clone the repository or download and extract the ZIP.
2. Open [index.html](./index.html) in Chrome or Edge. The snake starts moving on its own.
3. Select **50×** to watch a full run quickly, or **0.5×** to inspect individual turns.

The game runs offline. You only need Node.js if you want to run the tests.

| Control | Effect |
| --- | --- |
| Pause / Resume | Stops or resumes live play. Training can continue while paused. |
| 0.5×, 1×, 2×, 5×, 50× | Changes playback speed. |
| Train 1,000 more games | Updates the learned values without resetting the current board. |

Reloading the page starts a fresh training session and resets the scores.

## How the snake makes decisions

### Practice games

At startup, the agent plays 3,000 practice games in batches of 100. At each step, it observes the candy’s direction relative to its head and checks for obstacles straight ahead, to the right and to the left. Its Q-table stores a value for each of those three actions across 72 possible state combinations.

The agent sometimes tries a random action. That probability starts at 33.2% and gradually approaches 1.2%. After each move, the agent updates the selected action’s value using a learning rate of 0.08 and a discount factor of 0.82.

| Outcome | Reward |
| --- | ---: |
| Eat candy | +12 |
| Move closer to candy | +1 |
| Move farther away | −1.2 |
| Go 256 moves without eating | −10 |
| Hit a wall or the snake’s body | −15 |

### Live play

A move can look safe now and still trap the snake a few turns later. To prevent this, the game maps the board onto a loop that visits every cell exactly once before returning to the start.

The snake can take shortcuts as long as it preserves the order of its body on the loop, leaves room for its tail and avoids skipping the candy. It ranks those moves using the learned action values and the distance each move advances along the loop. As the board fills, the snake may take a longer route even when candy looks close.

**Reading the dashboard:** Each bar shows the average candy count for 100 practice games. The chart keeps the latest 50 batches. The live score and best run include the safety planner, so they can be much higher than the training averages.

## Reproduce the benchmark

With Node.js 18 or later, run this command from the folder containing [test.cjs](./test.cjs).

```sh
node test.cjs
```

The test uses a fixed random seed for training and resets the evaluation seed before each strategy. These results are from 100 games per strategy after 3,000 training games.

| Strategy | Mean candies per game | Best score | Boards cleared |
| --- | ---: | ---: | ---: |
| Random moves | 0.04 | 1 | 0/100 |
| Q-learning alone | 23.12 | 45 | 0/100 |
| Q-learning with the safety planner | 251.00 | 251 | 100/100 |

The full-board clears came from the combined strategy. The browser uses fresh randomness, so training scores and routes can vary.

The test also checks live movement, body collisions, growth and candy placement. It exits with an error if the trained agent fails to beat the random average by more than three candies or if live play misses a board clear.
