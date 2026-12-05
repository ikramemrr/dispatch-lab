# Dispatch Lab

A CPU scheduling visualizer for operating systems students. Change when processes arrive and how long they need the CPU, then see which process runs when and how the scheduling policy affects waiting time.

![Example Round Robin timeline with waiting time, turnaround time, and CPU utilization](./example.svg)

## Run it

Open `index.html` in a browser. No installation, server, or API key is required.

1. Load the example or enter your own arrivals and bursts.
2. Choose a policy and a Round Robin quantum.
3. Run the simulation. Select a timeline block to see its exact start and end times.
4. Read the comparison to see which policy has the lowest average waiting time for that workload.

Try the built-in example first.

## What it models

| Policy | How it picks the next process |
| --- | --- |
| FCFS | Runs jobs in arrival order. |
| SJF | Runs the shortest ready job to completion. |
| SRTF | Interrupts the running job if another arrives with a strictly shorter remaining time. |
| Round Robin | Gives each ready job a turn of at most one quantum. |

The simulation uses one CPU, whole time units, and zero context-switch cost. Equal arrivals use input order. For Round Robin, arrivals at the exact end of a time slice enter the queue before the time-sliced job goes to the back. Consecutive intervals for the same process are drawn as one block.

- **Turnaround** = finish − arrival
- **Waiting** = turnaround − burst
- **Response** = first start − arrival
- **CPU utilization** = busy time ÷ total time from zero × 100

## Source and tests

- `scheduler.js`: simulation and metrics, independent of the browser UI.
- `app.js`: workload inputs, timeline, tables, and comparison.
- `index.html` and `styles.css`: interface and responsive layout.
- `scheduler.test.cjs`: known schedules, validation, and runtime checks across all four algorithms.

Run the tests with Node.js 18 or later:

```sh
node --test scheduler.test.cjs
```

## Publish with GitHub Pages

Create a public GitHub repository named `dispatch-lab`. Upload the extracted project files to the repository root so that `index.html` is visible at the top level. Commit them on the default branch. In **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/(root)`, then save. If you use a different default branch, select that branch instead.

[GitHub Pages setup guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
