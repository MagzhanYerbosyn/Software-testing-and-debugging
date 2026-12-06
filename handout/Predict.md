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
