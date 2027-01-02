# Reinforce

A collection of hands-on reinforcement learning projects exploring how agents learn from the consequences of their decisions. Each project focuses on a question you can test by running the code.

**Start with [Candy Snake](./Reinforce%5BCandy-Snake%5D/README.md).** Can a snake learn to collect candy using only what it sees nearby? What changes when it also has a safe route around the board?

## Project directory

| Project | What you can try | Tools |
| --- | --- | --- |
| [Breadshift](./Breadshift/README.md) | Run a bakery shift and compare Q-learning with two restocking rules on simulated or imported hourly demand. | Offline HTML, JavaScript, Node.js for tests |
| [Candy Snake](./Reinforce%5BCandy-Snake%5D/README.md) | Watch an agent play and compare random moves, Q-learning and Q-learning with a route planner. | JavaScript, HTML Canvas, Node.js for tests |
| [Classic Snake](./snake.py) | Steer with the arrow keys and see how chasing the nearest candy can leave you trapped. This is a human-controlled companion game. | Python, Pygame |
| [Townfolk 2D](./Townfolk2D/README.md) | Preview three villagers, swap sprites and compare manual patrols with rule-based shopping and eating. | Unity 6, C#, offline browser preview |

## How reinforcement learning works

An **agent** observes its **environment**, chooses an **action** and receives a **reward**. Over many attempts, it learns a **policy**, a way to choose actions that improve its total reward over time.

In Candy Snake, the agent sees the candy’s direction and nearby obstacles. It can go straight, turn left or turn right. Eating candy earns a reward, while crashing ends the run with a penalty. A turn that brings the snake closer to candy can also cut off its escape route. That makes the game a useful way to study the difference between immediate rewards and long-term outcomes.

## Run the first experiment

1. Clone this repository or download and extract the ZIP.
2. Open [index.html](./Reinforce%5BCandy-Snake%5D/index.html) locally in a browser. No installation is required for autoplay.
3. Watch the training chart and the live score. The chart tracks practice games using Q-learning. Live play also uses a planner that keeps a safe path open.

To compare the three strategies, run the benchmark from the repository root with Node.js 18 or later.

```sh
node "Reinforce[Candy-Snake]/test.cjs"
```

| Strategy | Average candies per game | Full boards in 100 games |
| --- | ---: | ---: |
| Random moves | 0.04 | 0 |
| Q-learning alone | 23.12 | 0 |
| Q-learning with a Hamiltonian cycle planner | 251.00 | 100 |

These results come from a fixed-seed test after 3,000 practice games. Q-learning improved candy collection, while the combined strategy cleared the board in every test game. The [project guide](./Reinforce%5BCandy-Snake%5D/README.md) explains how the planner selects shortcuts.

## Ideas for future projects

These experiments are proposals. The project directory above lists what you can run today.

| Area | Experiment | Method to explore | What to measure |
| --- | --- | --- | --- |
| Decision-making | Choose among options with unknown payouts | Multi-armed bandits | Reward lost while exploring |
| Navigation | Find a route through a maze with hazards | SARSA and Q-learning | Success rate and path length |
| Control | Balance a pole on a moving cart | Deep Q-network (DQN) | Steps before the pole falls |
| Coordination | Guide two agents to shared goals without collisions | Multi-agent reinforcement learning | Completed tasks and collisions |

## Adding a project

Give each experiment its own folder and README. Describe the problem, what the agent can observe, which actions it can take and how rewards are calculated. Include a run command, a simple baseline and a repeatable test. Add a link to the project directory when the experiment is ready to run.
