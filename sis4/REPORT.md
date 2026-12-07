# Report

## A workload model

### Which operations and what proportions

`60% for list of the items, 30% for the concrete item by id, and 10% for the search`

### Think time

Left the same thinking time as in handout

```python
wait_time = between(0.5, 1.5)
```

### Where the mix came from

Just thought to add something slower to see what happens. For search left 10%, so for balance removed from GET items

## A performance requirements

> With 100 concurrent users on the mixed workload (60% GET /items, 30% GET /items/[id], 10% GET /search, think time 0.5–1.5 s): p95 under 300 ms, p99 under 500 ms, error rate under 1%, sustained for 2 minutes, on MacBook Air M5, 16 GB RAM, macOS 26, Python 3.14.6, Locust 2.48.0, server and load generator on the same machine, with no database and JSON responses.

## Results

Aggregated row from `results/users_N_stats.csv` (all endpoints combined). Response times in ms.

| Load level | Throughput (req/s) | p50 | p95 | p99 | Error rate     |
| ---------- | ------------------ | --- | --- | --- | -------------- |
| 50 users   | 46.68              | 56  | 210 | 210 | 0% (0 / 5547)  |
| 100 users  | 93.31              | 56  | 210 | 210 | 0% (0 / 10902) |
| 150 users  | 136.05             | 80  | 220 | 280 | 0% (0 / 15624) |
| 200 users  | 144.37             | 380 | 540 | 630 | 0% (0 / 16291) |
| 250 users  | 145.55             | 710 | 880 | 960 | 0% (0 / 16130) |
