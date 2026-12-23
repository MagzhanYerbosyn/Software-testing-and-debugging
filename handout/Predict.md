## Part 1 — Predict

Little's Law is the only tool you need:

> **L = λ × W**
> concurrency = throughput × response time

1. **What is the server's capacity, in requests per second?**
   You have `WORKERS` and `WORK_SECONDS`. That is enough.

2. **How many requests per second does one virtual user generate?**
   Think time averages 1.0 s. Add the response time you expect at low load.

3. **How many users will it take to saturate the server?**

```
Server capacity:   5 workers / 0.05 = 100 req/s
Per user:          1 / (1.0 + 0.05) = 0.952 req/s (L = 1 user, W = 1.05 time, and λ = L / W)
Users at the knee: 100 / 0.952 = 105 users
```

## Part 2 — Run it

Run these steps, giving each one about a minute to settle:

| Step | Users | Spawn rate |
| ---- | ----- | ---------- |
| 1    | 20    | 5          |
| 2    | 50    | 10         |
| 3    | 100   | 20         |
| 4    | 150   | 25         |
| 5    | 200   | 50         |

At each step record three numbers from the **Statistics** tab:

| Users | Requests/s | Median (50%) | p95  |
| ----- | ---------- | ------------ | ---- |
| 20    | 18.7       | 56           | 58   |
| 50    | 45.8       | 56           | 74   |
| 100   | 89.4       | 110          | 180  |
| 150   | 92.2       | 610          | 690  |
| 200   | 92.7       | 1200         | 1200 |

- **Below the knee** — 20, 50
- **At the knee** — near 100
- **Above it** — 150, 200

`1. Where was the knee?`

near 100

`2. How close was your prediction?`

|             | Predicted   | Actual                          |
| ----------- | ----------- | ------------------------------- |
| Capacity    | 100 req/s   | (92.2 + 92.7) / 2 = 92.45 req/s |
| Per user    | 0.952 req/s | 18.7 / 20 = 0.934 req/s         |
| At the knee | 105         | 100                             |

`3. Why is the measured capacity slightly below the theoretical one?`

Each request takes 0.56 ms, not 0.50. That's because parsing HTTP, building JSON, writing the socket and thread switching add around 6 ms.

So if we divide 5 workers / 0.056 = 89.2, so this is what was measured

Locust runs on the same machine and competes with the server for CPU.
