# A prediction, and an explanation of the gap

```python
WORKERS = 10
WORK_SECONDS = 0.05
SLOW_SECONDS = 0.20
```

Average time = 0.6 \* 0.05 + 0.3 \* 0.05 + 0.1 \* 0.20 = 0.065

```
Server capacity:  10 workers / 0.065 = 153.8 req/s
Per user:          1 / (1.0 + 0.065) = 0.939 req/s (L = 1 user, W = 1.065 time, and λ = L / W)
Users at the knee: 153.8 / 0.939 = 163.79 users
```
